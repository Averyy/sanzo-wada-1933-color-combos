import json
import shutil
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np

from wada import catalogue, color, measure, pipeline, swatches

FOLDER = catalogue.ROOT / "viewer"
PAGE = Path(__file__).parent / "page"
QUALITY = 84
PLATE_EDGE = 60

VIEWS = {
    "pair": ((-0.06, -0.24, 1.06, 1.46), 560),
    "triple": ((-0.05, -0.26, 1.05, 1.56), 560),
    "fourfold": ((-0.10, -0.13, 1.10, 1.06), 560),
    "card": ((-0.95, -0.06, 1.95, 1.02), 340),
}


@lru_cache(maxsize=1)
def _calibration():
    cv2.setNumThreads(1)
    return pipeline.Calibration()


def _box(shape, rows):
    if shape == "plate":
        outline = np.concatenate([r["outline"] for r in rows])
        return np.r_[outline.min(0) - PLATE_EDGE, outline.max(0) + PLATE_EDGE], 420
    view, width = VIEWS[shape]
    if shape == "card":
        top, bottom = np.array(rows[0]["outline"]), np.array(rows[-1]["outline"])
        frame = np.array([top[0], top[1], bottom[3]])
        known = np.array([[0, 0], [1, 0], [0, 1]], float)
    else:
        chip = {r["swatch"].rsplit("-", 1)[1]: r["outline"] for r in rows}
        known, frame = [], []
        for position, (u0, v0, u1, v1) in swatches.CHIPS[shape].items():
            if position in chip:
                known += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
                frame += chip[position]
        known, frame = np.array(known), np.array(frame)
    to_scan = np.linalg.lstsq(np.c_[known, np.ones(len(known))], frame, rcond=None)[0]
    u0, v0, u1, v1 = view
    corners = np.array([[u0, v0, 1], [u1, v0, 1], [u1, v1, 1], [u0, v1, 1]]) @ to_scan
    return np.r_[corners.min(0), corners.max(0)], width


def _save(path, rgb):
    path.parent.mkdir(parents=True, exist_ok=True)
    if not cv2.imwrite(str(path), cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, QUALITY]):
        raise OSError(f"could not write {path}")


def _crops(job):
    (copy, pid, frame), pages = job
    calibration = _calibration()
    scan = measure.image(pid, frame)
    for page, indices in pages.items():
        rows = [calibration.rows[i] for i in indices]
        box, width = _box(page.split("-")[0], rows)
        x0, y0 = np.maximum(np.floor(box[:2]), 0).astype(int)
        x1, y1 = np.minimum(np.ceil(box[2:]), scan.shape[1::-1]).astype(int)
        scale = min(1.0, width / (x1 - x0))
        raw = cv2.resize(scan[y0:y1, x0:x1], None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        linear = calibration.picture(copy, raw, np.median(calibration.factor[indices], axis=0))
        fixed = np.round(np.clip(color.encode(np.clip(linear, 0, 1)), 0, 255)).astype(np.uint8)
        name = catalogue.published(page)
        _save(FOLDER / "scans" / copy / f"{name}-scan.webp", raw)
        _save(FOLDER / "scans" / copy / f"{name}-calibrated.webp", fixed)
    return len(pages)


def crops():
    jobs = defaultdict(lambda: defaultdict(list))
    for i, row in enumerate(_calibration().rows):
        shape, number = row["swatch"].split("-")[:2]
        jobs[row["copy"], row["pid"], row["frame"]][f"{shape}-{number}"].append(i)
    with ProcessPoolExecutor(measure.WORKERS) as pool:
        return sum(pool.map(_crops, [(at, dict(pages)) for at, pages in jobs.items()], chunksize=4))


def geometry():
    round_ = lambda values: [round(float(v), 4) for v in values]
    out = {}
    for name, shape in measure.SHAPES.items():
        chips = {position: round_(box) for position, box in swatches.CHIPS[name].items()}
        out[catalogue.PUBLISHED[name]] = {"size": [shape.width, shape.height], "outline": [round_(p) for p in shape.outline], "chips": chips}
    for plate in catalogue.load("plates"):
        boxes = np.array([area["box"] for area in plate["areas"]], float)
        low, size = boxes[:, :2].min(0), boxes[:, 2:].max(0) - boxes[:, :2].min(0)
        chips = {area["id"]: round_(np.r_[(b[:2] - low) / size, (b[2:] - low) / size]) for area, b in zip(plate["areas"], boxes)}
        out[plate["id"]] = {"size": size.tolist(), "chips": chips}
    return out


def data(content):
    script = json.dumps({key: content[key] for key in ("colors", "combinations", "copies")} | {"geometry": geometry()}, ensure_ascii=False, separators=(",", ":"))
    FOLDER.mkdir(exist_ok=True)
    (FOLDER / "data.js").write_text(f"window.WADA = {script};\n", encoding="utf-8")
    for item in PAGE.iterdir():
        shutil.copyfile(item, FOLDER / item.name)


def write(content):
    data(content)
    return crops()
