import csv
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

SITE = Path(__file__).resolve().parents[1]
OUT = SITE / "src" / "fonts"
LATIN = "".join(map(chr, range(0x20, 0x7F))) + "\u00a0\u00b0\u00b1\u00d7\u00e9\u2013\u2018\u2019\u201c\u201d\u2026\u2212"
LONG = {"\u014c": "O", "\u014d": "o"}
MACRON = "\u0304"
TITLE = "配色總鑑"
FONTS = {
    "OldStandardTT-Italic": "latin",
    "OldStandardTT-Bold": "latin",
    "OldStandardTT-Regular": "latin",
    "Archivo-Medium": "latin",
    "BricolageGrotesque-ExtraBold": "latin",
    "ShipporiMinchoB1-ExtraBold": "title",
    "ShipporiMinchoB1-Regular": "japanese",
}
JAPANESE_PAGES = {"ShipporiMinchoB1-ExtraBold-Japanese": "ShipporiMinchoB1-ExtraBold"}
NOT_HEADINGS = re.compile("。|alt:|share:|counter:|spread:|copy|skip:|original:")


def on_japanese_pages(path):
    return "ja" in path.relative_to(SITE / "src").parts or path.stem in ("ja", "japanese")


def headings():
    used = set(TITLE + "、。・（）「」『』〜：？ ")
    with (SITE.parent / "dataset" / "colors.csv").open(encoding="utf-8") as file:
        for row in csv.DictReader(file):
            used |= set(row["kanji_modern"])
    for path in (SITE / "src").rglob("*"):
        if not on_japanese_pages(path) or path.suffix not in (".astro", ".md", ".ts"):
            continue
        text = path.read_text(encoding="utf-8")
        if path.suffix == ".md":
            text = "".join(line for line in text.splitlines() if line.startswith(("#", "heading:")))
        elif path.suffix == ".ts":
            text = "".join(line for line in text.splitlines() if not NOT_HEADINGS.search(line))
        used |= {c for c in text if ord(c) > 0x2E7F}
    return "".join(sorted(used))


def japanese():
    used = set(TITLE)
    with (SITE.parent / "dataset" / "colors.csv").open(encoding="utf-8") as file:
        for row in csv.DictReader(file):
            used |= set(row["kana"] + row["kanji"] + row["kanji_modern"])
    for path in (SITE / "src").rglob("*"):
        if path.suffix in (".astro", ".md", ".ts") and not on_japanese_pages(path):
            used |= {c for c in path.read_text(encoding="utf-8") if ord(c) > 0x2E7F}
    return "".join(sorted(used)) + "、。・（）「」 "


def anchored(font, base, mark):
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for table in lookup.SubTable:
            table = getattr(table, "ExtSubTable", table)
            if table.LookupType != 4 or base not in table.BaseCoverage.glyphs or mark not in table.MarkCoverage.glyphs:
                continue
            record = table.MarkArray.MarkRecord[table.MarkCoverage.glyphs.index(mark)]
            anchor = table.BaseArray.BaseRecord[table.BaseCoverage.glyphs.index(base)].BaseAnchor[record.Class]
            if anchor:
                return anchor.XCoordinate - record.MarkAnchor.XCoordinate, anchor.YCoordinate - record.MarkAnchor.YCoordinate
    raise ValueError(f"no place for {mark} on {base}")


def add_long_vowels(font):
    names, shapes = font.getBestCmap(), font.getGlyphSet()
    for code, letter in LONG.items():
        base, mark = names[ord(letter)], names[ord(MACRON)]
        pen = TTGlyphPen(None)
        for glyph, move in ((base, (0, 0)), (mark, anchored(font, base, mark))):
            drawing = DecomposingRecordingPen(shapes)
            shapes[glyph].draw(drawing)
            drawing.replay(TransformPen(pen, (1, 0, 0, 1, *move)))
        name = f"uni{ord(code):04X}"
        font.setGlyphOrder([*font.getGlyphOrder(), name])
        font["glyf"][name] = pen.glyph()
        font["hmtx"][name] = font["hmtx"][base]
        for table in font["cmap"].tables:
            if table.isUnicode():
                table.cmap[ord(code)] = name


def make(source, text, name=None):
    font = TTFont(source)
    if any(c in text for c in LONG):
        add_long_vowels(font)
    missing = "".join(c for c in text if ord(c) not in font.getBestCmap() and not c.isspace())
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["kern", "liga", "ccmp", "locl", "mark", "tnum", "palt"]
    options.hinting = False
    cut = subset.Subsetter(options)
    cut.populate(text=text)
    cut.subset(font)
    target = OUT / f"{name or source.stem}.woff2"
    font.flavor = "woff2"
    font.save(target)
    print(f"{target.name:36}{target.stat().st_size / 1000:7.1f} KB  missing: {missing or '-'}")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    texts = {"latin": LATIN + "".join(LONG), "title": TITLE, "japanese": japanese()}
    for name, source in JAPANESE_PAGES.items():
        make(Path(sys.argv[1]) / f"{source}.ttf", headings(), name)
    if "--japanese-pages" in sys.argv:
        sys.exit()
    for name, kind in FONTS.items():
        make(Path(sys.argv[1]) / f"{name}.ttf", texts[kind])
