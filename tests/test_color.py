import numpy as np
import pytest

from wada import color

PUBLISHED_CIEDE2000 = [
    ((50, 2.6772, -79.7751), (50, 0, -82.7485), 2.0425),
    ((50, -1.3802, -84.2814), (50, 0, -82.7485), 1.0),
    ((50, 2.49, -0.001), (50, -2.49, 0.0009), 7.1792),
    ((50, 2.49, -0.001), (50, -2.49, 0.0011), 7.2195),
    ((50, 2.5, 0), (73, 25, -18), 27.1492),
    ((22.7233, 20.0904, -46.694), (23.0331, 14.973, -42.5619), 2.0373),
    ((90.8027, -2.0831, 1.441), (91.1528, -1.6435, 0.0447), 1.4441),
]


@pytest.mark.parametrize("first, second, expected", PUBLISHED_CIEDE2000)
def test_colour_difference_matches_the_published_pairs(first, second, expected):
    found = color.delta_e(np.array([first], float), np.array([second], float))
    assert found[0] == pytest.approx(expected, abs=1e-4)


def test_hex_and_lab_agree_with_css():
    assert color.hex_to_lab("#FF0000") == pytest.approx([54.29, 80.81, 69.89], abs=0.02)
    assert color.lab_to_hex(np.array([54.29, 80.81, 69.89])) == "#FF0000"
