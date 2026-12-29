from dataclasses import dataclass, field

import numpy as np
from scipy.interpolate import PchipInterpolator, make_smoothing_spline
from scipy.optimize import least_squares
from scipy.sparse import lil_matrix

from wada import catalogue, color

GREY_NAMES = [f"g{i:02d}" for i in range(20)]
NOMINAL_DENSITY = 0.05 + 0.10 * np.arange(20)


def grey_reference():
    measured = np.array(list(catalogue.load("greys").values()))
    density = -np.log10(color.lab_to_xyz(measured)[..., 1]).mean(0)
    steps = np.arange(1, 20)
    trend = lambda values: np.r_[values[0], np.polyval(np.polyfit(steps, values[1:], 2), steps)]
    lab = np.stack([color.density_to_lightness(NOMINAL_DENSITY + trend(density - NOMINAL_DENSITY)), trend(measured[..., 1].mean(0)), trend(measured[..., 2].mean(0))], -1)
    return color.lab_to_linear(lab)


GREY_LINEAR = grey_reference()

SWOP_WHITE = np.array([0.70840, 0.73595, 0.57104])
SWOP_AIMS = {
    "cyan": ((54.7, -36.9, -40.0), 4),
    "magenta": ((46.2, 70.0, -1.5), 5),
    "yellow": ((84.6, -5.1, 84.7), 6),
    "red": ((46.1, 64.3, 43.4), 8),
    "green": ((51.3, -61.5, 28.7), 7),
    "blue": ((24.7, 20.2, -41.0), 6),
    "cyan_tint": ((78.56, -10.21, -9.88), 5),
    "magenta_tint": ((76.68, 16.50, 0.22), 5),
    "yellow_tint": ((87.19, -2.81, 23.91), 5),
    "red_tint": ((75.45, 14.38, 18.09), 5),
    "green_tint": ((77.19, -13.48, 10.01), 5),
    "blue_tint": ((67.52, 5.64, -12.25), 5),
}

KNOTS = np.array([0, 22, 36, 52, 75, 105, 140, 175, 205, 230, 248, 262.0])
KNOT_FREEDOM = np.array([1.5, 2.0, 2.2, 1.8, 1.4, 1.2, 1.2, 1.2, 1.2, 1.5, 2.0, 2.5])
LEVELS = np.arange(0, 280, 0.25)
CLIP_LIMIT = 0.80


def grey_levels(chart):
    return np.array([chart[name] for name in GREY_NAMES], float)


@dataclass(frozen=True)
class ToneCurve:
    levels: np.ndarray
    lut: np.ndarray = field(repr=False)

    @classmethod
    def fit(cls, levels, smoothing=6.0):
        levels = np.asarray(levels, float)
        target = color.encode(GREY_LINEAR)
        weight = np.where(np.arange(20) < 15, 1.0, 0.5)
        lut = []
        for c in range(3):
            x = levels[::-1, c]
            gap = make_smoothing_spline(x, target[::-1, c] - x, w=weight[::-1], lam=smoothing)
            y = x + gap(x)
            knots_x, knots_y = np.r_[0, x], np.r_[0, y]
            inside = PchipInterpolator(knots_x, knots_y)
            top = color.decode(knots_y[-3:])
            slope = (top[-1] - top[0]) / (knots_x[-1] - knots_x[-3])
            linear = color.decode(inside(np.minimum(LEVELS, x[-1])))
            linear = np.where(LEVELS > x[-1], top[-1] + slope * (LEVELS - x[-1]), linear)
            lut.append(linear)
        return cls(levels, np.array(lut).T)

    def __call__(self, levels):
        levels = np.asarray(levels)
        if levels.dtype.kind in "iu":
            index = levels.astype(int) * 4
            return np.stack([self.lut[index[..., c], c] for c in range(3)], -1)
        return np.stack([np.interp(levels[..., c], LEVELS, self.lut[:, c]) for c in range(3)], -1)


def pool(charts):
    stack = color.decode(np.array([grey_levels(c) for c in charts]))
    middle = np.median(stack, axis=0)
    gains = np.median((stack / middle)[:, :10], axis=1)
    return color.encode(np.median(stack / gains[:, None], axis=0)), gains


def chart_colours(charts, curve, gains):
    seen = {}
    for chart, gain in zip(charts, gains):
        for name, level in chart.items():
            if name not in GREY_NAMES:
                seen.setdefault(name, []).append(curve(np.array([level], float))[0] / gain)
    seen = {name: np.median(values, axis=0) for name, values in seen.items()}
    for name in ("red", "red_tint"):
        halves = [f"red_{half}{name[3:]}" for half in "ab"]
        if name not in seen and all(h in seen for h in halves):
            seen[name] = np.mean([seen[h] for h in halves], axis=0)
    return seen


def repeat_effects(linear, colours, volumes, places):
    y = np.log(np.asarray(linear, float))
    sets = [sorted(set(colours)), sorted(set(volumes)), sorted(set(places))]
    columns = [np.array([s.index(v) for v in values]) for s, values in zip(sets, (colours, volumes, places))]
    n, v, p = map(len, sets)
    design = np.zeros((len(y), n + v + p))
    rows = np.arange(len(y))
    for offset, column in zip((0, n, n + v), columns):
        design[rows, offset + column] = 1
    centred = np.zeros((2, n + v + p))
    centred[0, n : n + v] = centred[1, n + v :] = 30
    effects, errors = [], []
    for c in range(3):
        weight = np.ones(len(y))
        for _ in range(25):
            root = np.sqrt(weight)
            system = np.vstack([design * root[:, None], centred])
            found = np.linalg.lstsq(system, np.r_[y[:, c] * root, 0, 0], rcond=None)[0]
            gap = y[:, c] - design @ found
            sigma = 1.48 * np.median(np.abs(gap)) * np.sqrt(len(y) / (len(y) - n - v - p + 2))
            weight = 1 / np.maximum(1, np.abs(gap) / (1.5 * sigma))
        system = np.vstack([design * np.sqrt(weight)[:, None], centred])
        effects.append(found[n:])
        errors.append(np.sqrt(np.diag(np.linalg.pinv(system.T @ system)))[n:] * sigma)
    effects, errors = np.array(effects).T, np.array(errors).T
    named = lambda table: (dict(zip(sets[1], table[:v])), dict(zip(sets[2], table[v:])))
    return named(effects), named(errors)


def _basis(encoded):
    encoded = np.asarray(encoded, float)
    eye = np.eye(len(KNOTS))
    return np.stack([np.interp(encoded, KNOTS, row) for row in eye], -1)


def _lab(linear):
    return color.linear_to_lab(np.clip(linear, 1e-6, None))


def _white_preserving(free):
    m, free = np.empty((3, 3)), np.reshape(free, (3, 2))
    for row in range(3):
        others = [c for c in range(3) if c != row]
        m[row, others] = free[row]
        m[row, row] = 1 - free[row].sum()
    return m


@dataclass(frozen=True)
class Model:
    cameras: dict
    shifts: dict
    gains: dict
    matrices: dict

    def true(self, copy, linear):
        linear = np.atleast_2d(np.asarray(linear, float))
        encoded = color.encode(np.clip(linear, 0, None))
        shifted = color.decode(encoded + np.einsum("nck,ck->nc", _basis(encoded), self.shifts[copy]))
        return shifted / self.gains[copy] @ self.matrices[self.cameras[copy]].T

    def lab(self, copy, linear):
        return _lab(self.true(copy, linear))

    def as_json(self):
        return {
            "knots": KNOTS.tolist(),
            "cameras": self.cameras,
            "level_shifts": {k: np.round(v, 4).tolist() for k, v in self.shifts.items()},
            "gains": {k: round(float(v), 6) for k, v in self.gains.items()},
            "matrices": {k: np.round(v, 6).tolist() for k, v in self.matrices.items()},
        }

    @classmethod
    def from_json(cls, stored):
        return cls(
            stored["cameras"],
            {k: np.array(v) for k, v in stored["level_shifts"].items()},
            stored["gains"],
            {k: np.array(v) for k, v in stored["matrices"].items()},
        )


def chart_targets(charts):
    white = charts["white"] @ color.RGB_TO_XYZ.T / SWOP_WHITE
    return {
        name: ((color.lab_to_xyz(np.array(lab)) * white) @ color.XYZ_TO_RGB.T, tolerance)
        for name, (lab, tolerance) in SWOP_AIMS.items()
        if name in charts
    }


def fit_model(paints, charts, cameras, anchored, paint_sigma=2.2, chip_sigma=1.5, robust=1.5, shift_scale=1.0, skip=()):
    copies, lenses = list(cameras), sorted(set(cameras.values()))
    usable = {c: {n: v for n, v in paints[c].items() if v[2] < CLIP_LIMIT} for c in copies}
    shared = sorted(n for n in {n for c in copies for n in usable[c]} - set(skip) if sum(n in usable[c] for c in copies) >= 2)
    seen = [(c, n) for c in copies for n in shared if n in usable[c]]
    owner = np.array([copies.index(c) for c, _ in seen])
    paint = np.array([shared.index(n) for _, n in seen])
    lens = np.array([lenses.index(cameras[c]) for c, _ in seen])
    level = color.encode(np.array([usable[c][n][0] for c, n in seen]))
    sigma = np.sqrt(paint_sigma**2 + chip_sigma**2 / np.array([usable[c][n][1] for c, n in seen]))
    basis = _basis(level)

    patches = [(c, n, *target) for c in copies for n, target in chart_targets(charts[c]).items()]
    chart_owner = np.array([copies.index(p[0]) for p in patches])
    chart_lens = np.array([lenses.index(cameras[p[0]]) for p in patches])
    chart_true = np.array([p[2] for p in patches])
    chart_level = color.encode(np.array([charts[p[0]][p[1]] for p in patches]))
    chart_sigma = np.array([p[3] for p in patches], float)
    chart_basis = _basis(chart_level)

    n_matrix, n_copy, n_knot = 6 * len(lenses), len(copies), len(KNOTS)
    head = n_matrix + n_copy + n_copy * 3 * n_knot
    gain_sigma = np.array([0.015 if c in anchored else 0.25 for c in copies])
    pairs = [
        (a, b)
        for a in range(n_copy)
        for b in range(a + 1, n_copy)
        if cameras[copies[a]] == cameras[copies[b]] and copies[a] not in anchored and copies[b] not in anchored
    ]

    def split(p):
        forward = np.array([_white_preserving(p[6 * i : 6 * i + 6]) for i in range(len(lenses))])
        gains = np.exp(p[n_matrix : n_matrix + n_copy])
        shifts = p[n_matrix + n_copy : head].reshape(n_copy, 3, n_knot)
        return forward, gains, shifts, p[head:].reshape(-1, 3)

    def moved(encoded, table, who, shifts):
        return color.decode(encoded + np.einsum("nck,nck->nc", table, shifts[who]))

    def residuals(p):
        forward, gains, shifts, true = split(p)
        made = np.einsum("nij,nj->ni", forward[lens], true[paint]) * gains[owner][:, None]
        gap = (_lab(made) - _lab(moved(level, basis, owner, shifts))) / sigma[:, None]
        gap = gap / np.sqrt(1 + (np.linalg.norm(gap, axis=1, keepdims=True) / robust) ** 2)
        chart = np.einsum("nij,nj->ni", forward[chart_lens], chart_true)
        chart = (_lab(chart) - _lab(moved(chart_level, chart_basis, chart_owner, shifts))) / chart_sigma[:, None]
        return np.concatenate(
            [
                gap.ravel(),
                chart.ravel(),
                p[n_matrix : n_matrix + n_copy] / gain_sigma,
                (shifts / (KNOT_FREEDOM * shift_scale)).ravel(),
                (np.diff(shifts, 2, axis=2) / (1.6 * shift_scale)).ravel(),
                *(((shifts[a] - shifts[b]) / 0.8).ravel() for a, b in pairs),
            ]
        )

    first = np.array([np.mean([usable[c][n][0] for c in copies if n in usable[c]], axis=0) for n in shared])
    start = np.r_[np.zeros(head), first.ravel()]
    pattern = lil_matrix((len(residuals(start)), len(start)), dtype=int)
    pattern[:, :head] = 1
    for row, j in enumerate(paint):
        pattern[3 * row : 3 * row + 3, head + 3 * j : head + 3 * j + 3] = 1
    done = least_squares(residuals, start, jac_sparsity=pattern, x_scale="jac", max_nfev=60)
    forward, gains, shifts, _ = split(done.x)
    return Model(
        dict(cameras),
        dict(zip(copies, shifts)),
        dict(zip(copies, gains.tolist())),
        {name: np.linalg.inv(m) for name, m in zip(lenses, forward)},
    )
