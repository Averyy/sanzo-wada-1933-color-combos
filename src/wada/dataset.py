import csv
import json
from functools import lru_cache

import numpy as np

from wada import catalogue, color, consensus, measure, pipeline

FOLDER = catalogue.ROOT / "dataset"
DIFFERENT = 5.0
SAME_PAINT = 3.0

TYPES = catalogue.PUBLISHED | {"card": "monthly", "plate": "composition"}
MODERN_START = {"pair": 0, "triple": 120, "fourfold": 240}
LAST_IN_FIRST_EDITION = {"pair": 120, "triple": 120, "fourfold": 108}
CHANGED = ("pair-42", "fourfold-49")
EDITION = {"a-first": "first", "a-boxed": "boxed", "b-cased": "cased", "b-reprint": "reprint"}
LABELS_OF = {"first": "first", "boxed": "boxed", "cased": "cards", "reprint": "cards"}
MONTHS = ("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")

ABOUT = {
    "book": "Haishoku Sōkan (配色總鑑), Wada Sanzō, Hakubisha, 1933-35",
    "source": "National Diet Library Digital Collections scans of four physical copies",
    "color": "CIELAB, D50, 2 degree observer, relative to a perfect white diffuser; the same numbers work in CSS lab()",
    "hex": "nearest displayable sRGB color; in_srgb is false where the paint lies outside sRGB and the hex is the closest match",
    "delta_e": "CIEDE2000 distance from the value given for the color name",
    "limits": "the colors are those of the paper today; nothing is corrected for ninety years of fading or yellowing",
}


@lru_cache(maxsize=None)
def _shown(lab):
    lab = np.array(lab)
    return color.lab_to_hex(lab), color.in_srgb(lab)


def shade(lab):
    lab = (np.round(np.asarray(lab, float), 1) + 0.0).tolist()
    code, inside = _shown(tuple(lab))
    return {"hex": code, "lab": lab, "in_srgb": inside}


def distance(a, b):
    return float(color.delta_e(np.asarray(a, float)[None], np.asarray(b, float)[None])[0])


def printed_as(swatch, editions, names, printed):
    found = []
    for edition in editions:
        book = LABELS_OF[edition]
        name = names[catalogue.load("labels")[book][swatch]]
        english = printed["default_english"].get(name["english"], name["english"])
        kanji = name["kanji"] if book == "cards" else printed["default_kanji"].get(name["id"], name["kanji"])
        label = {"english": english, "kana": name["kana"], "kanji": kanji} | printed[book].get(swatch, {})
        changed = {k: v for k, v in label.items() if v != name.get(k)}
        same = [f for f in found if f["label"] == changed]
        if same:
            same[0]["editions"].append(edition)
        elif changed:
            found.append({"editions": [edition], "label": changed})
    return [{"editions": f["editions"]} | f["label"] for f in found]


class Paints:
    def __init__(self, calibration):
        self.seen = {}
        for row, lab, name in zip(calibration.rows, calibration.lab, measure.colours_of(calibration.rows)):
            if name and not measure.spoiled(row):
                self.seen.setdefault(name, {}).setdefault(row["copy"], []).append((row["swatch"], lab, row["clipped_high"]))
        self.copy_value, self.value, self.spread = {}, {}, {}
        for name, copies in self.seen.items():
            weights = {}
            for copy, chips in copies.items():
                labs, clipped = np.array([c[1] for c in chips]), np.array([c[2] for c in chips])
                at = consensus.locate(labs, consensus.trust(clipped), consensus.CHIP_REACH)
                self.copy_value[copy, name] = at
                self.spread[copy, name] = float(np.median([distance(lab, at) for lab in labs]))
                weights[copy] = consensus.copy_weight(len(chips), np.median(clipped), catalogue.COPIES[copy].camera == "2011")
            order = list(copies)
            self.value[name] = consensus.locate([self.copy_value[c, name] for c in order], [weights[c] for c in order], consensus.COPY_REACH)

    def looks_like(self, copy, swatch, lab, name):
        if len(self.seen[name][copy]) > 1 and distance(lab, self.copy_value[copy, name]) <= DIFFERENT:
            return None
        if len(self.seen[name][copy]) == 1 and distance(lab, self.value[name]) <= DIFFERENT:
            return None
        others = [(distance(lab, at), other) for (c, other), at in self.copy_value.items() if c == copy and other != name]
        gap, nearest = min(others)
        return nearest if gap <= SAME_PAINT else None


def colours(paints, names, combinations):
    family = {name: family for family, members in catalogue.load("families").items() for name in members}
    meanings = catalogue.load("meanings")
    used = {}
    for combination in combinations:
        for swatch in combination["colors"]:
            used.setdefault(swatch["color"], []).append(combination["id"])
    out = []
    for name in names.values():
        value = shade(paints.value[name["id"]])
        copies = {}
        for copy in catalogue.COPIES:
            if (copy, name["id"]) in paints.copy_value:
                own = shade(paints.copy_value[copy, name["id"]])
                copies[copy] = own | {
                    "delta_e": round(distance(own["lab"], value["lab"]), 1),
                    "chips": len(paints.seen[name["id"]][copy]),
                    "chip_spread": round(paints.spread[copy, name["id"]], 1),
                }
        gaps = {copy: own["delta_e"] for copy, own in copies.items()}
        out.append(
            {key: name[key] for key in ("id", "english", "kana", "kanji", "kanji_modern", "romaji")}
            | {"meaning": meanings[name["id"]]["meaning"]}
            | ({"meaning_note": meanings[name["id"]]["note"]} if "note" in meanings[name["id"]] else {})
            | {"family": family[name["id"]]}
            | value
            | {"oklch": color.lab_to_oklch(value["lab"]), "differs_in": [c for c, gap in gaps.items() if gap > DIFFERENT], "copies": copies, "used_in": used.get(name["id"], [])}
        )
    return out


def _swatches(calibration, paints, names, printed, editions, copies, page):
    labels = catalogue.load("labels")[LABELS_OF[editions[0]]]
    shape = page.split("-")[0]
    places = catalogue.POSITIONS.get(shape) or [key.rsplit("-", 1)[1] for key in labels if key.startswith(f"{page}-")]
    out = []
    for position in places:
        key = f"{page}-{position}"
        name = labels[key]
        value = shade(paints.value[name])
        entry = {"position": position, "color": name, "english": names[name]["english"], "hex": value["hex"]}
        measured = {}
        for copy in copies:
            found = calibration.chip(copy, key)
            if found is None:
                continue
            row, lab = found
            if "share" in row and "share" not in entry:
                entry["share"] = row["share"]
            own = shade(lab)
            chip = {"hex": own["hex"], "lab": own["lab"], "delta_e": round(distance(own["lab"], value["lab"]), 1)}
            like = None if measure.spoiled(row) else paints.looks_like(copy, key, lab, name)
            note = catalogue.load("blemishes").get(copy, {}).get(key, {}).get("note")
            measured[copy] = chip | ({"looks_like": like} if like else {}) | ({"note": note} if note else {})
        entry["measured"] = measured
        labelled = printed_as(key, editions, names, printed)
        if labelled:
            entry["printed_as"] = labelled
        out.append(entry)
    return out


def _scan(at):
    return {"pid": at["pid"], "frame": at["frame"], "page": catalogue.page_url(at["pid"], at["frame"]), "image": catalogue.image_url(at["pid"], at["frame"])}


def _entry(calibration, paints, names, printed, page, copies, editions, suffix=""):
    shape, number = page.rsplit("-", 1)
    number = int(number)
    entry = {"id": catalogue.published(page) + suffix, "series": "B" if shape == "card" else "A", "type": TYPES[shape], "number": number}
    if shape == "card":
        entry |= {"month": (number - 1) // 6 + 1, "month_name": MONTHS[(number - 1) // 6]}
    elif "first" in editions:
        entry["modern_number"] = MODERN_START[shape] + number
    entry["editions"] = editions
    entry["colors"] = _swatches(calibration, paints, names, printed, editions, copies, page)
    pages = catalogue.load("pages")
    entry["scans"] = {copy: _scan(pages[copy][page]) for copy in copies}
    return entry


def _plates(calibration, paints, names):
    out = []
    for number, plate in enumerate(catalogue.load("plates"), 1):
        swatches = []
        for area in plate["areas"]:
            _, lab = calibration.chip("a-first", f"{plate['id']}-{area['id']}")
            own, value = shade(lab), shade(paints.value[area["colour"]])
            gap = distance(lab, paints.copy_value["a-first", area["colour"]])
            chip = {"hex": own["hex"], "lab": own["lab"], "delta_e": round(distance(own["lab"], value["lab"]), 1)}
            swatches.append({"position": area["id"], "color": area["colour"], "english": names[area["colour"]]["english"], "hex": value["hex"], "match_delta_e": round(gap, 1), "measured": {"a-first": chip}})
        out.append({"id": plate["id"], "series": "A", "type": TYPES["plate"], "number": number, "title": plate["title"], "editions": ["first"], "colors": swatches, "scans": {"a-first": _scan(plate)}})
    return out


def combinations(calibration, paints, names, printed):
    pages = catalogue.load("pages")
    entry = lambda *args: _entry(calibration, paints, names, printed, *args)
    out = []
    for page in pages["a-boxed"]:
        shape, number = page.split("-")
        if page in CHANGED:
            out += [entry(page, ["a-boxed"], ["boxed"]), entry(page, ["a-first"], ["first"], "-first")]
        elif int(number) <= LAST_IN_FIRST_EDITION[shape]:
            out.append(entry(page, ["a-boxed", "a-first"], ["first", "boxed"]))
        else:
            out.append(entry(page, ["a-boxed"], ["boxed"]))
    out += _plates(calibration, paints, names)
    for page in pages["b-cased"]:
        reprinted = page in pages["b-reprint"] and page not in catalogue.MISSING["b-reprint"]
        out.append(entry(page, ["b-cased", "b-reprint"] if reprinted else ["b-cased"], ["cased", "reprint"] if reprinted else ["cased"]))
    return out


def build():
    calibration = pipeline.Calibration()
    names = {n["id"]: n for n in catalogue.load("names")}
    printed = catalogue.load("printed")
    paints = Paints(calibration)
    found = combinations(calibration, paints, names, printed)
    copies = [{"id": c.id, "series": c.series, "edition": EDITION[c.id], "description": c.description, "pids": list(c.volumes)} for c in catalogue.COPIES.values()]
    return {"about": ABOUT, "copies": copies, "colors": colours(paints, names, found), "combinations": found}, calibration


def _table(name, header, rows):
    with (FOLDER / f"{name}.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)


def _json(content):
    lines = ["{"]
    for key in ("about", "copies"):
        lines.append(f'"{key}": {json.dumps(content[key], ensure_ascii=False)},')
    for key, end in (("colors", ","), ("combinations", "")):
        body = ",\n".join(json.dumps(item, ensure_ascii=False) for item in content[key])
        lines.append(f'"{key}": [\n{body}\n]{end}')
    return "\n".join(lines) + "\n}\n"


def write():
    content, calibration = build()
    FOLDER.mkdir(exist_ok=True)
    (FOLDER / "wada.json").write_text(_json(content), encoding="utf-8")

    copies = list(catalogue.COPIES)
    _table(
        "colors",
        ["id", "english", "kana", "kanji", "kanji_modern", "romaji", "meaning", "family", "hex", "L", "a", "b", "oklch_l", "oklch_c", "oklch_h", "in_srgb", "combinations", "differs_in"]
        + [f"{c}_{k}" for c in copies for k in ("hex", "L", "a", "b", "chips")],
        [
            [c["id"], c["english"], c["kana"], c["kanji"], c["kanji_modern"], c["romaji"], c["meaning"], c["family"], c["hex"], *c["lab"], *c["oklch"], c["in_srgb"], len(c["used_in"]), " ".join(c["differs_in"])]
            + [v for copy in copies for v in ([c["copies"][copy]["hex"], *c["copies"][copy]["lab"], c["copies"][copy]["chips"]] if copy in c["copies"] else [""] * 5)]
            for c in content["colors"]
        ],
    )
    _table(
        "combinations",
        ["id", "series", "type", "number", "modern_number", "month", "editions", "colors", "names", "hexes"],
        [
            [
                c["id"], c["series"], c["type"], c["number"], c.get("modern_number", ""), c.get("month", ""), " ".join(c["editions"]),
                " ".join(s["color"] for s in c["colors"]), " | ".join(s["english"] for s in c["colors"]), " ".join(s["hex"] for s in c["colors"]),
            ]
            for c in content["combinations"]
        ],
    )
    _table(
        "swatches",
        ["combination", "position", "color", "english", "hex", "share"],
        [[c["id"], s["position"], s["color"], s["english"], s["hex"], s.get("share", "")] for c in content["combinations"] for s in c["colors"]],
    )
    names = measure.colours_of(calibration.rows)
    value = {c["id"]: c["lab"] for c in content["colors"]}
    plates = {f"{p['id']}-{a['id']}": a["colour"] for p in catalogue.load("plates") for a in p["areas"]}
    rows = []
    for row, lab, name in zip(calibration.rows, calibration.lab, names):
        name = name or plates[row["swatch"]]
        own = shade(lab)
        x0, y0 = np.min(row["sampled"], axis=0)
        x1, y1 = np.max(row["sampled"], axis=0)
        rows.append(
            [row["copy"], catalogue.published(row["swatch"]), name, own["hex"], *own["lab"], own["in_srgb"], round(distance(own["lab"], value[name]), 1), *row["level"], row["clipped_high"], *row["linear"]]
            + [row["pid"], row["frame"], *(round(float(v)) for v in (x0, y0, x1, y1))]
        )
    _table(
        "measurements",
        ["copy", "swatch", "color", "hex", "L", "a", "b", "in_srgb", "delta_e", "scan_r", "scan_g", "scan_b", "clipped", "linear_r", "linear_g", "linear_b", "pid", "frame", "x0", "y0", "x1", "y1"],
        rows,
    )
    return content
