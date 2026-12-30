import csv
import math

from wada import catalogue, color

FOLDER = catalogue.ROOT / "plugin" / "skills" / "sanzo-wada-colors" / "references"


def _table(name, header, rows):
    FOLDER.mkdir(parents=True, exist_ok=True)
    with (FOLDER / f"{name}.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)


def _contrast(hexes):
    return max(color.contrast(a, b) for i, a in enumerate(hexes) for b in hexes[i + 1 :])


def write(content):
    _table(
        "colors",
        ["id", "english", "japanese", "reading", "meaning", "family", "hex", "oklch", "combinations"],
        [[c["id"], c["english"], c["kanji"], c["romaji"], c["meaning"], c["family"], c["hex"], " ".join(map(str, c["oklch"])), len(c["used_in"])] for c in content["colors"]],
    )
    rows = []
    for c in content["combinations"]:
        hexes = [s["hex"] for s in c["colors"]]
        shares = " ".join(str(round(100 * s["share"])) for s in c["colors"] if "share" in s)
        rows.append([c["id"], c.get("modern_number", ""), c.get("month", ""), " ".join(s["color"] for s in c["colors"]), " ".join(hexes), shares, math.floor(10 * _contrast(hexes)) / 10])
    _table("combinations", ["id", "modern_number", "month", "colors", "hexes", "shares", "contrast"], rows)
