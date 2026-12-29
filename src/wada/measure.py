import json
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np

from wada import calibrate, catalogue, charts, frames, strips, swatches

WORKERS = 5
CHIP_MARGIN = 0.15
MAIN_STRIP = (0.12, 0.13, 0.88, 0.94)
ACCENT_STRIP = (0.12, 0.18, 0.88, 0.86)
PLATE_MARGIN = 0.16
REPEAT_CLIP_LIMIT = 0.03

WINDOWS = {"LT": (0, 0), "LB": (0, 1), "RT": (1, 0), "RB": (1, 1)}
SHAPES = {"pair": frames.PAIR, "triple": frames.TRIPLE, "fourfold": frames.FOURFOLD}
BACKING_ROWS = ((0.03, 0.10), (0.20, 0.35), (0.45, 0.55), (0.65, 0.80), (0.92, 0.985))
BACKING_COLUMNS = ((0.008, 0.035), (0.965, 0.992))
BOUND_STRIPS = {"left": 0.222, "right": 0.351, "band": (0.250, 0.325), "span": (0.07, 0.94), "reach": 190}


def image(pid, frame):
    return cv2.cvtColor(cv2.imread(str(catalogue.frame_path(pid, frame))), cv2.COLOR_BGR2RGB)


def run(work, jobs):
    with ProcessPoolExecutor(WORKERS) as pool:
        return [row for rows in pool.map(work, jobs, chunksize=2) for row in rows]


def _chart(job):
    copy, pid = job
    cv2.setNumThreads(1)
    frame = catalogue.chart_frame(catalogue.COPIES[copy], pid)
    found = charts.read(image(pid, frame), catalogue.COPIES[copy].chart)
    patches = {name: [round(float(v), 3) for v in p["mean"]] for name, p in found["patches"].items()}
    roughest = max(float(p["std"].max()) for p in found["patches"].values())
    return [{"copy": copy, "pid": pid, "frame": frame, "scale": round(found["scale"], 4), "roughest_patch": round(roughest, 2), "patches": patches}]


def read_charts():
    return run(_chart, [(c.id, pid) for c in catalogue.COPIES.values() for pid in c.volumes])


def curves(readings):
    out = {}
    for copy in catalogue.COPIES:
        rows = [r for r in readings if r["copy"] == copy]
        patches = [r["patches"] for r in rows]
        levels, gains = calibrate.pool(patches)
        curve = calibrate.ToneCurve.fit(levels)
        out[copy] = (curve, dict(zip([r["pid"] for r in rows], gains)), calibrate.chart_colours(patches, curve, gains))
    return out


def window(shape, key):
    h, w = shape[:2]
    if key is None:
        return 0, 0, w, h
    x, y = WINDOWS[key]
    return x * (w // 2), y * (h // 2), w if x else w // 2, h if y else h // 2


def part(quad, box):
    u0, v0, u1, v1 = box
    at = lambda u, v: (1 - v) * ((1 - u) * quad[0] + u * quad[1]) + v * ((1 - u) * quad[3] + u * quad[2])
    return np.array([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)])


def _row(copy, swatch, pid, frame, sample, outline, **extra):
    r = lambda v, n: np.round(np.asarray(v, float), n).tolist()
    return {
        "copy": copy, "swatch": swatch, "pid": pid, "frame": frame,
        "outline": r(outline, 1), "sampled": r(sample.quad, 1), "pixels": sample.pixels,
        "level": r(sample.level, 2), "spread": r(sample.spread, 2),
        "clipped_low": round(float(sample.clipped_low.max()), 4), "clipped_high": round(float(sample.clipped_high.max()), 4),
        "unevenness": round(sample.unevenness, 2), "rejected": round(sample.rejected, 4),
        "linear": r(sample.linear, 6), **extra,
    }


def _panels(job):
    copy, pid, frame, items, blemishes, curve = job
    cv2.setNumThreads(1)
    rgb = image(pid, frame)
    lines = frames.line_map(rgb)
    out = []
    for page, key in items:
        shape = page.split("-")[0]
        placed = frames.find(rgb, SHAPES[shape], window(rgb.shape, key), 1.0, lines)
        if placed is None:
            raise ValueError(f"{copy} {page}: printed frame not found")
        for position, box in swatches.CHIPS[shape].items():
            swatch, outline = f"{page}-{position}", swatches.corners(placed, box)
            clean = blemishes.get(swatch, {}).get("sample")
            quad = part(outline, clean) if clean else swatches.corners(placed, swatches.inset(box, CHIP_MARGIN))
            fit = {"support": min(placed.support), "residual": round(placed.residual, 2)}
            out.append(_row(copy, swatch, pid, frame, swatches.measure(rgb, quad, curve), outline, place=key, **fit))
    return out


def _stack(rgb, copy, wanted):
    if copy == "b-cased":
        return strips.find(rgb)
    best = None
    for tolerance in (36, 100):
        for scale in (1.0, 1.01, 1.02, 0.99):
            try:
                found = strips.find(rgb, scale=scale, tolerance=tolerance, **BOUND_STRIPS)
            except ValueError:
                continue
            rank = (len(found.quads) == wanted, -abs(sum(found.heights) - strips.STACK_HEIGHT * scale))
            if best is None or rank > best[0]:
                best = (rank, found)
        if best and best[0][0]:
            break
    return best[1]


def backing(rgb, curve):
    h, w = rgb.shape[:2]
    areas = [rgb[int(a * h) : int(b * h), int(c * w) : int(d * w)] for a, b in BACKING_ROWS for c, d in BACKING_COLUMNS]
    return np.array([curve(np.median(area.reshape(-1, 3), axis=0)[None])[0] for area in areas])


def _card(job):
    copy, pid, frame, page, names, curve = job
    cv2.setNumThreads(1)
    rgb = image(pid, frame)
    stack = _stack(rgb, copy, len(names))
    if len(stack.quads) != len(names):
        raise ValueError(f"{copy} {page}: {len(stack.quads)} strips found, {len(names)} expected")
    total = sum(stack.heights)
    board = {"backing": np.round(backing(rgb, curve).mean(0), 6).tolist()} if copy == "b-cased" else {}
    out = []
    for name, quad, height in zip(names, stack.quads, stack.heights):
        if name in catalogue.MISSING.get(copy, ()):
            continue
        main = name.endswith("-main")
        sample = swatches.measure(rgb, part(quad, MAIN_STRIP if main else ACCENT_STRIP), curve)
        out.append(_row(copy, name, pid, frame, sample, quad, share=round(height / total, 4), **board))
    return out


def _chart_board(job):
    pid, frame, curve = job
    return [backing(image(pid, frame), curve)]


def _plate(job):
    plate, curve = job
    rgb = image(plate["pid"], plate["frame"])
    quad = lambda b: np.array([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], float)
    out = []
    for area in plate["areas"]:
        boxes = area.get("sampled") or [swatches.inset(area["box"], PLATE_MARGIN)]
        parts = [swatches.measure(rgb, quad(b), curve) for b in boxes]
        weight = [p.pixels for p in parts]
        linear = np.average([p.linear for p in parts], axis=0, weights=weight)
        row = _row("a-first", f"{plate['id']}-{area['id']}", plate["pid"], plate["frame"], parts[int(np.argmax(weight))], quad(area["box"]), place=plate["side"])
        out.append(row | {"linear": np.round(linear, 6).tolist(), "level": np.round(np.average([p.level for p in parts], axis=0, weights=weight), 2).tolist(), "pixels": int(sum(weight))})
    return out


def sample_all(curve_of):
    pages, labels, blemishes = (catalogue.load(name) for name in ("pages", "labels", "blemishes"))
    jobs = {}
    for copy in ("a-boxed", "a-first"):
        for page, at in pages[copy].items():
            jobs.setdefault((copy, at["pid"], at["frame"]), []).append((page, at.get("window")))
    rows = run(_panels, [(c, pid, frame, items, blemishes.get(c, {}), curve_of[c]) for (c, pid, frame), items in jobs.items()])
    cards = []
    for copy in ("b-cased", "b-reprint"):
        for page, at in pages[copy].items():
            if page in catalogue.MISSING.get(copy, ()):
                continue
            names = [key for key in labels["cards"] if key.startswith(f"{page}-")]
            cards.append((copy, at["pid"], at["frame"], page, names, curve_of[copy]))
    rows += run(_card, cards)
    rows += run(_plate, [(plate, curve_of["a-first"]) for plate in catalogue.load("plates")])
    return rows


def board_reference(rows, curve):
    copy = catalogue.COPIES["b-cased"]
    cards = {(r["pid"], r["frame"]) for r in rows if r["copy"] == copy.id}
    everywhere = sorted(cards | {(pid, catalogue.chart_frame(copy, pid)) for pid in copy.volumes})
    return np.median(np.concatenate(run(_chart_board, [(pid, frame, curve) for pid, frame in everywhere])), axis=0)


def colours_of(rows):
    labels = catalogue.load("labels")
    return [labels[catalogue.COPIES[r["copy"]].labels].get(r["swatch"]) for r in rows]


def corrections(rows, reference):
    factor = {i: np.ones(3) for i in range(len(rows))}
    report = {"board_reference": np.round(reference, 6).tolist()}
    names = colours_of(rows)
    clean = [names[i] and not spoiled(r) and max(r["clipped_low"], r["clipped_high"]) < REPEAT_CLIP_LIMIT and min(r["linear"]) > 0.02 for i, r in enumerate(rows)]
    for i, r in enumerate(rows):
        if r["copy"] == "b-cased":
            factor[i] = reference / np.array(r["backing"])

    first = [i for i, r in enumerate(rows) if r["copy"] == "a-first" and clean[i]]
    (volumes, places), (volume_error, place_error) = calibrate.repeat_effects(
        [rows[i]["linear"] for i in first], [names[i] for i in first], [rows[i]["pid"] for i in first], [rows[i]["place"] for i in first]
    )
    report["a-first"] = {"place_percent": _percent(places), "place_error": _percent(place_error), "volume_percent_not_applied": _percent(volumes), "volume_error": _percent(volume_error)}
    places = places | {"L": (places["LT"] + places["LB"]) / 2, "R": (places["RT"] + places["RB"]) / 2}
    for i, r in enumerate(rows):
        if r["copy"] == "a-first":
            factor[i] = np.exp(-places[r["place"]])

    bound = [i for i, r in enumerate(rows) if r["copy"] == "b-reprint" and clean[i]]
    depth = {i: np.mean([p[1] for p in rows[i]["sampled"]]) for i in bound}
    middle = np.median([depth[i] for i in bound if not rows[i]["swatch"].endswith("-main")])
    zone = ["main" if rows[i]["swatch"].endswith("-main") else "upper" if depth[i] < middle else "lower" for i in bound]
    (volumes, zones), (volume_error, zone_error) = calibrate.repeat_effects(
        [rows[i]["linear"] for i in bound], [names[i] for i in bound], [rows[i]["pid"] for i in bound], zone
    )
    report["b-reprint"] = {"volume_percent": _percent(volumes), "volume_error": _percent(volume_error), "zone_percent_not_applied": _percent(zones), "zone_error": _percent(zone_error)}
    for i, r in enumerate(rows):
        if r["copy"] == "b-reprint":
            factor[i] = np.full(3, np.exp(-volumes[r["pid"]].mean()))
    return np.array([factor[i] for i in range(len(rows))]), report


def _percent(effects):
    return {name: np.round(100 * value, 2).tolist() for name, value in effects.items()}


def spoiled(row):
    return catalogue.load("blemishes").get(row["copy"], {}).get(row["swatch"], {}).get("exclude", False)


def paints(rows, linear):
    found = {}
    for r, name, value in zip(rows, colours_of(rows), linear):
        if name and not spoiled(r):
            found.setdefault(r["copy"], {}).setdefault(name, []).append((value, r["clipped_high"]))
    return {
        copy: {name: (np.median([v for v, _ in seen], axis=0), len(seen), float(np.median([c for _, c in seen]))) for name, seen in named.items()}
        for copy, named in found.items()
    }


def write(name, content):
    (catalogue.DATA / f"{name}.json").write_text(json.dumps(content, ensure_ascii=False, indent=None, separators=(",", ":")).replace("},{", "},\n{") + "\n")
