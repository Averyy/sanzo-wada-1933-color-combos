from dataclasses import dataclass, field

import cv2
import numpy as np
from scipy.optimize import minimize
from scipy.stats import norm

CLIPPING = 0.01
HIGHEST_SAFE_LEVEL = 252
RED_TO_GREEN_SPREAD = 1.1
SPREAD_FREEDOM = 0.18

CHIPS = {
    "pair": {"left": (0.035, 0.062, 0.497, 0.937), "right": (0.497, 0.062, 0.963, 0.937)},
    "triple": {"left": (0.030, 0.073, 0.339, 0.940), "middle": (0.339, 0.073, 0.651, 0.940), "right": (0.651, 0.073, 0.968, 0.940)},
    "fourfold": {
        "top": (0.275, 0.050, 0.733, 0.350),
        "left": (0.047, 0.350, 0.500, 0.650),
        "right": (0.500, 0.355, 0.960, 0.658),
        "bottom": (0.271, 0.650, 0.730, 0.956),
    },
}


@dataclass(frozen=True)
class Sample:
    linear: np.ndarray
    level: np.ndarray
    spread: np.ndarray
    clipped_low: np.ndarray
    clipped_high: np.ndarray
    rejected: float
    unevenness: float
    pixels: int
    quad: np.ndarray = field(repr=False)


def inset(box, margin):
    u0, v0, u1, v1 = box
    du, dv = (u1 - u0) * margin, (v1 - v0) * margin
    return u0 + du, v0 + dv, u1 - du, v1 - dv


def corners(placement, box):
    u0, v0, u1, v1 = box
    return placement.points([[u0, v0], [u1, v0], [u1, v1], [u0, v1]])


def pixels(rgb, quad):
    x0, y0 = np.maximum(np.floor(quad.min(0)).astype(int), 0)
    x1, y1 = np.ceil(quad.max(0)).astype(int) + 1
    patch = rgb[y0:y1, x0:x1]
    mask = np.zeros(patch.shape[:2], np.uint8)
    cv2.fillConvexPoly(mask, np.round((quad - (x0, y0)) * 256).astype(np.int32), 1, cv2.LINE_8, 8)
    yy, xx = np.nonzero(mask)
    return patch[yy, xx], np.column_stack([xx + x0, yy + y0])


def _cells(quad, xy, n):
    origin, a, b = quad[0], quad[1] - quad[0], quad[3] - quad[0]
    uv = np.linalg.solve(np.column_stack([a, b]), (xy - origin).T)
    i, j = np.clip((uv * n).astype(int), 0, n - 1)
    return j * n + i


def level_beyond_white(values, expected_spread):
    seen = np.bincount(values[values <= HIGHEST_SAFE_LEVEL], minlength=HIGHEST_SAFE_LEVEL + 1)
    levels = np.nonzero(seen)[0]
    count, hidden, edge = seen[levels], len(values) - seen.sum(), HIGHEST_SAFE_LEVEL + 0.5

    def misfit(p):
        mean, spread = p[0], np.exp(p[1])
        share = norm.cdf((levels + 0.5 - mean) / spread) - norm.cdf((levels - 0.5 - mean) / spread)
        likelihood = count @ np.log(np.maximum(share, 1e-9)) + hidden * norm.logsf((edge - mean) / spread)
        return -400 * likelihood / len(values) + 0.5 * ((p[1] - np.log(expected_spread)) / SPREAD_FREEDOM) ** 2

    start = [max(values.mean(), HIGHEST_SAFE_LEVEL - 2), np.log(expected_spread)]
    return minimize(misfit, start, method="Nelder-Mead", options={"xatol": 0.01, "fatol": 0.001}).x[0]


def measure(rgb, quad, curve, grid=6, tolerance=(14, 14, 14)):
    values, xy = pixels(rgb, quad)
    values = values.astype(np.int16)
    centre = np.median(values, axis=0)
    noise = 1.4826 * np.median(np.abs(values - centre), axis=0)
    limit = np.maximum(tolerance, 4 * noise)
    keep = (np.abs(values - centre) <= limit).all(axis=1)
    cell = _cells(quad, xy, grid)
    means = np.array([values[(cell == k) & keep].mean(0) if ((cell == k) & keep).sum() > 20 else centre for k in range(grid * grid)])
    kept = values[keep]
    linear, level, spread = curve(kept).mean(0), kept.mean(0), kept.std(0)
    clipped = (kept >= 254).mean(0)
    whole = [c for c in range(3) if clipped[c] <= CLIPPING]
    for c in set(range(3)) - set(whole):
        guide = max(whole, key=lambda k: level[k]) if whole else c
        level[c] = level_beyond_white(kept[:, c], RED_TO_GREEN_SPREAD * max(spread[guide], 0.5))
        linear[c] = curve(level[None])[0, c]
    return Sample(
        linear=linear,
        level=level,
        spread=spread,
        clipped_low=(kept <= 1).mean(0),
        clipped_high=clipped,
        rejected=float(1 - keep.mean()),
        unevenness=float(np.abs(means - centre).max()),
        pixels=int(keep.sum()),
        quad=quad,
    )
