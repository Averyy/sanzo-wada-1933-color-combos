import hashlib
import json
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from functools import partial

import cv2
import numpy as np

from wada import catalogue, color, measure, viewer

PICTURES = catalogue.ROOT / "site" / "public" / "paper"
LIST = catalogue.ROOT / "site" / "src" / "data" / "paper.json"
WIDTHS = {"large": 1440, "small": 800}
CARD_WIDTHS = {"large": 1040, "small": 480}
SHEET = 5 / 4
ROOM = {"pair": 1.1, "triple": 1.0, "fourfold": 1.1}
QUALITY = 80
BESIDE_THE_PAGE = 0.12


def _page_only(linear):
    edges = np.concatenate([linear[:, :12], linear[:, -12:]], axis=1)
    on_page = np.median(edges.mean(2), axis=1) > BESIDE_THE_PAGE
    rows = np.flatnonzero(on_page)
    return linear[rows[0] : rows[-1] + 1]


def _sheet(box, shape):
    x0, y0, x1, y1 = box
    if shape == "card":
        return np.array([x0, y1 - (x1 - x0) / SHEET, x1, y1])
    width = (x1 - x0) * ROOM[shape]
    middle = np.array([x0 + x1, y0 + y1]) / 2
    half = np.array([width, width / SHEET]) / 2
    return np.r_[middle - half, middle + half]


def _encoded(rgb, width):
    scale = min(1.0, width / rgb.shape[1])
    small = cv2.resize(rgb, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA) if scale < 1 else rgb
    done, data = cv2.imencode(".webp", cv2.cvtColor(small, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, QUALITY])
    if not done:
        raise OSError("could not encode a picture")
    return data.tobytes(), small.shape[1], small.shape[0]


def _pictures(job, folder):
    (copy, pid, frame), pages = job
    calibration = viewer._calibration()
    scan = measure.image(pid, frame)
    out = {}

    def cut(box, indices, name, widths):
        x0, y0 = np.maximum(np.floor(box[:2]), 0).astype(int)
        x1, y1 = np.minimum(np.ceil(box[2:]), scan.shape[1::-1]).astype(int)
        linear = calibration.picture(copy, scan[y0:y1, x0:x1], np.median(calibration.factor[indices], axis=0))
        rgb = np.round(np.clip(color.encode(np.clip(_page_only(linear), 0, 1)), 0, 255)).astype(np.uint8)
        entry = {}
        for size, width in widths.items():
            data, w, h = _encoded(rgb, width)
            file = f"{name}-{w}-{hashlib.sha256(data).hexdigest()[:8]}.webp"
            (folder / file).write_bytes(data)
            entry[size] = {"file": file, "width": w, "height": h}
        return entry

    for page, (identifier, indices) in pages.items():
        shape = page.split("-")[0]
        box, _ = viewer._box(shape, [calibration.rows[i] for i in indices])
        entry = {"copy": copy}
        if shape in ("card", "plate"):
            entry |= cut(box, indices, identifier, CARD_WIDTHS)
        else:
            entry |= cut(_sheet(box, shape), indices, identifier, WIDTHS)
        if shape == "card":
            entry["sheet"] = cut(_sheet(box, shape), indices, f"{identifier}-sheet", WIDTHS)
        out[identifier] = entry
    return out


def write(content, wanted=None, folder=PICTURES):
    folder.mkdir(parents=True, exist_ok=True)
    calibration = viewer._calibration()
    rows = defaultdict(list)
    for i, row in enumerate(calibration.rows):
        shape, number = row["swatch"].split("-")[:2]
        rows[row["copy"], catalogue.published(f"{shape}-{number}")].append(i)
    jobs = defaultdict(dict)
    for combination in content["combinations"]:
        identifier = combination["id"]
        if wanted and identifier not in wanted:
            continue
        copy = next(iter(combination["scans"]))
        indices = rows[copy, identifier.removesuffix("-first")]
        first = calibration.rows[indices[0]]
        page = "-".join(first["swatch"].split("-")[:2])
        jobs[copy, first["pid"], first["frame"]][page] = (identifier, indices)
    with ProcessPoolExecutor(measure.WORKERS) as pool:
        made = {}
        for some in pool.map(partial(_pictures, folder=folder), jobs.items(), chunksize=2):
            made |= some
    return {c["id"]: made[c["id"]] for c in content["combinations"] if c["id"] in made}


def publish(content):
    made = write(content)
    keep = {cut[size]["file"] for entry in made.values() for cut in (entry, entry.get("sheet", entry)) for size in WIDTHS}
    for old in PICTURES.glob("*.webp"):
        if old.name not in keep:
            old.unlink()
    LIST.parent.mkdir(parents=True, exist_ok=True)
    LIST.write_text(json.dumps(made, separators=(",", ":")) + "\n", encoding="utf-8")
    return len(made)
