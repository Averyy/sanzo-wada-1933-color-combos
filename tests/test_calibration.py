import numpy as np
import pytest

from wada import check, swatches


@pytest.mark.parametrize("share_hidden", [0.3, 0.7])
def test_a_burnt_out_channel_is_recovered(share_hidden):
    noise = np.random.default_rng(1935).normal(0, 2.6, 200_000)
    true_level = 252.5 - np.quantile(noise, 1 - share_hidden)
    scanned = np.clip(np.round(true_level + noise), 0, 255).astype(np.int16)
    assert swatches.level_beyond_white(scanned, 2.6) == pytest.approx(true_level, abs=0.3)


def test_the_grey_steps_of_every_chart_come_out_at_their_reference():
    for copy, result in check.greys().items():
        assert result["lightness error"] < 1, copy
        assert result["cast"] < 1.5, copy
        assert result["calibrated"] < result["scan as published"] / 2, copy
