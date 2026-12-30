import csv
import json
from collections import Counter

import pytest

from wada import catalogue, color


@pytest.fixture(scope="module")
def wada():
    return json.loads((catalogue.ROOT / "dataset" / "wada.json").read_text(encoding="utf-8"))


def test_every_combination_of_every_edition_is_there(wada):
    editions = Counter((edition, c["type"]) for c in wada["combinations"] for edition in c["editions"])
    assert editions == {
        ("boxed", "two-color"): 120,
        ("boxed", "three-color"): 120,
        ("boxed", "four-color"): 120,
        ("first", "two-color"): 120,
        ("first", "three-color"): 120,
        ("first", "four-color"): 108,
        ("first", "composition"): 2,
        ("cased", "monthly"): 72,
        ("reprint", "monthly"): 59,
    }
    sizes = {"two-color": 2, "three-color": 3, "four-color": 4}
    assert all(len(c["colors"]) == sizes.get(c["type"], len(c["colors"])) for c in wada["combinations"])


def test_modern_numbers_run_from_1_to_348(wada):
    assert sorted(c["modern_number"] for c in wada["combinations"] if "modern_number" in c) == list(range(1, 349))


def test_combinations_and_colours_refer_to_each_other(wada):
    colours = {c["id"]: c for c in wada["colors"]}
    used = {name: [] for name in colours}
    for combination in wada["combinations"]:
        for swatch in combination["colors"]:
            assert swatch["hex"] == colours[swatch["color"]]["hex"]
            assert swatch["measured"]
            used[swatch["color"]].append(combination["id"])
    assert all(used[name] == colour["used_in"] and used[name] for name, colour in colours.items())


def test_hex_shows_the_lab_value(wada):
    for colour in wada["colors"]:
        shown = color.delta_e(color.hex_to_lab(colour["hex"])[None], [colour["lab"]])[0]
        assert shown < (1 if colour["in_srgb"] else 3), colour["id"]


def test_the_two_combinations_that_changed_between_editions(wada):
    names = {c["id"]: {s["position"]: s["english"] for s in c["colors"]} for c in wada["combinations"]}
    assert names["two-color-42"] == {"left": "Violet", "right": "Orange Yellow"}
    assert names["two-color-42-first"] == {"left": "Violet", "right": "Yellow Ocher"}
    assert names["four-color-49"] == {"top": "Madder Brown", "left": "Dull Violet Black", "right": "Deep Grayish Olive", "bottom": "Vanderpoel's Blue"}
    assert names["four-color-49-first"] == {"top": "Dull Violet Black", "left": "Lemon Yellow", "right": "Violet Blue", "bottom": "Light Green Yellow"}


def test_the_skill_carries_the_same_colors(wada):
    table = lambda name: list(csv.DictReader((catalogue.ROOT / "plugin" / "skills" / "sanzo-wada-colors" / "references" / f"{name}.csv").open(encoding="utf-8")))
    assert {c["id"]: c["hex"] for c in table("colors")} == {c["id"]: c["hex"] for c in wada["colors"]}
    carried = {c["id"]: (c["colors"].split(), c["hexes"].split()) for c in table("combinations")}
    assert carried == {c["id"]: ([s["color"] for s in c["colors"]], [s["hex"] for s in c["colors"]]) for c in wada["combinations"]}
