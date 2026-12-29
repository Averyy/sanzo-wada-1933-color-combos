from concurrent.futures import ProcessPoolExecutor
from itertools import combinations

import numpy as np
from scipy.optimize import minimize_scalar

from wada import calibrate, catalogue, color, dataset, huntington, measure, pipeline

FOLDS = 5
STAGES = ("tone curve only", "full calibration")


def _lab(linear):
    return color.linear_to_lab(np.clip(linear, 1e-6, None))


def _apart(a, b):
    a, b = np.broadcast_arrays(np.asarray(a, float), np.asarray(b, float))
    return color.delta_e(a.reshape(-1, 3), b.reshape(-1, 3)).reshape(a.shape[:-1])


def greys():
    model, readings = pipeline.Calibration().model, pipeline.stored("charts")
    want = color.linear_to_lab(calibrate.GREY_LINEAR)
    out = {}
    for copy, (curve, _, _) in measure.curves(readings).items():
        levels = np.array([calibrate.grey_levels(r["patches"]) for r in readings if r["copy"] == copy])
        true = np.array([model.true(copy, curve(chart)) for chart in levels])
        exposure = np.median((true / calibrate.GREY_LINEAR)[:, :10, 1], axis=1)
        got = _lab(true / exposure[:, None, None])
        out[copy] = {
            "charts": len(levels),
            "scan as published": round(float(_apart(_lab(color.decode(levels)), want).mean()), 2),
            "calibrated": round(float(_apart(got, want).mean()), 2),
            "lightness error": round(float(np.abs(got - want)[..., 0].mean()), 2),
            "cast": round(float(np.hypot(*(got - want)[..., 1:].reshape(-1, 2).T).mean()), 2),
        }
    return out


def patches():
    model, readings = pipeline.Calibration().model, pipeline.stored("charts")
    out = {}
    for copy, (_, _, seen) in measure.curves(readings).items():
        targets = calibrate.chart_targets(seen)
        rows = [r["patches"] for r in readings if r["copy"] == copy]
        raw, cooked, lost = {}, {}, []
        back = np.linalg.inv(model.matrices[model.cameras[copy]])
        for name, (true, _) in targets.items():
            level = np.median([r[name] if name in r else np.mean([r[f"red_{half}{name[3:]}"] for half in "ab"], axis=0) for r in rows], axis=0)
            expected = back @ true
            raw[name] = _apart(_lab(color.decode(level)), _lab(true)).item()
            cooked[name] = _apart(_lab(model.true(copy, seen[name]) * model.gains[copy] @ back.T), _lab(expected)).item()
            lost += [name] if expected.min() < 0 else []
        out[copy] = {
            "scan as published": round(float(np.mean(list(raw.values()))), 2),
            "calibrated": round(float(np.mean(list(cooked.values()))), 2),
            "largest": {name: round(gap, 1) for name, gap in sorted(cooked.items(), key=lambda item: -item[1])[:3]},
            "outside the scan's range": lost,
        }
    return out


def _inputs():
    readings, rows = pipeline.stored("charts"), pipeline.stored("chips")
    found = measure.curves(readings)
    factor, _ = measure.corrections(rows, np.array(pipeline.stored("board")["linear"]))
    paints = measure.paints(rows, np.array([r["linear"] for r in rows]) * factor)
    return paints, {copy: v[2] for copy, v in found.items()}


def _fold(k):
    paints, charts = _inputs()
    names = sorted({n for named in paints.values() for n in named})
    left_out = names[k::FOLDS]
    model = calibrate.fit_model(paints, charts, {c.id: c.camera for c in catalogue.COPIES.values()}, pipeline.ANCHORED, skip=left_out)
    out = []
    for name in left_out:
        for a, b in combinations(catalogue.COPIES, 2):
            if name in paints[a] and name in paints[b]:
                x, y = paints[a][name][0], paints[b][name][0]
                out.append((float(_apart(_lab(x), _lab(y))), float(_apart(model.lab(a, x)[0], model.lab(b, y)[0]))))
    return out


def held_out():
    with ProcessPoolExecutor(FOLDS) as pool:
        table = np.array([row for rows in pool.map(_fold, range(FOLDS)) for row in rows])
    summary = {stage: {"median": round(float(np.median(table[:, i])), 2), "p90": round(float(np.percentile(table[:, i], 90)), 2)} for i, stage in enumerate(STAGES)}
    return summary | {"comparisons": len(table)}


def ridgway():
    book = catalogue.load("ridgway")
    calibration = pipeline.Calibration()
    paints = dataset.Paints(calibration)
    shared = [name for name in book if name in paints.value]
    wada, plate = (np.array([source(name) for name in shared]) for source in (lambda n: paints.value[n], lambda n: book[n]["lab"]))
    gap = _apart(wada, plate)
    return {"names": len(shared), "median": round(float(np.median(gap)), 2), "median difference in L*, a*, b*": np.round(np.median(wada - plate, axis=0), 1).tolist()}


def _light_factor(theirs, ours):
    apart = lambda factor: _apart(color.linear_to_lab(theirs * factor), ours).mean()
    return minimize_scalar(apart, bounds=(0.6, 1.4), method="bounded").x


def other_library():
    pages = sorted(int(p.stem) for p in huntington.FOLDER.glob("*.jpg"))
    if not pages:
        return "no pages in sources/huntington"
    with ProcessPoolExecutor(measure.WORKERS) as pool:
        found = list(pool.map(huntington.measure, pages))
    seen = [page["chips"] for page in found]
    calibration = pipeline.Calibration()
    out = {"pages": len(pages), "chips": sum(map(len, seen)), "lightest chip": max(chip["lab"][0] for chips in seen for chip in chips.values()), "error of its own target": round(float(np.mean([page["held_out_mean"] for page in found])), 2)}
    for copy in ("a-first", "a-boxed"):
        gaps = {"as measured": [], "with one light factor per page": []}
        for chips in seen:
            ours = np.array([calibration.chip(copy, name)[1] for name in chips])
            theirs = color.lab_to_linear(np.array([chip["lab"] for chip in chips.values()]))
            for label, factor in zip(gaps, (1, _light_factor(theirs, ours))):
                gaps[label].extend(_apart(color.linear_to_lab(theirs * factor), ours))
        out[copy] = {label: {"median": round(float(np.median(v)), 2), "largest": round(float(max(v)), 2)} for label, v in gaps.items()}
    return out


def report():
    print("Grey steps of every chart, average CIEDE2000 from the reference")
    for copy, line in greys().items():
        print(f"  {copy}: {line}")
    print("Colour patches of the charts, average CIEDE2000 from the printing standard")
    for copy, line in patches().items():
        print(f"  {copy}: {line}")
    print("The same colour name in two copies, for names left out of the fit")
    print(f"  {held_out()}")
    print("The first edition in the Huntington Library, measured through its own colour target")
    print(f"  {other_library()}")
    print("Colours that share a name with Ridgway's book of 1912, whose plates were measured separately")
    print(f"  {ridgway()}")
