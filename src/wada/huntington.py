import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.optimize import least_squares, minimize

from wada import catalogue, color, frames, swatches

FOLDER = catalogue.SOURCES / "huntington" / "2097"
PLATE_AT_PAGE = {"first album": (21670, 55), "second album": (21678, 63)}
LAST_PAGE_OF_FIRST_ALBUM = 21672

CERTIFIED = np.array(
    [
        [39.12, 13.24, 15.07], [65.43, 18.11, 18.72], [49.87, -4.34, -22.29], [44.26, -13.80, 22.85], [55.56, 9.82, -24.49],
        [70.82, -33.43, -0.35], [63.51, 34.26, 59.60], [39.92, 11.81, -46.07], [52.24, 48.55, 18.51], [97.06, -0.40, 1.13],
        [92.02, -0.60, 0.23], [87.34, -0.75, 0.21], [82.14, -1.06, 0.43], [72.06, -1.19, 0.28], [62.15, -1.07, 0.19],
        [49.25, -0.16, 0.01], [38.62, -0.18, -0.04], [28.86, 0.54, 0.60], [16.19, -0.05, 0.73], [8.29, -0.81, 0.19],
        [3.44, -0.23, 0.49], [31.41, 20.98, -19.43], [72.46, -24.45, 55.93], [72.95, 16.83, 68.80], [29.37, 13.06, -49.49],
        [54.91, -38.91, 30.77], [43.96, 52.00, 30.01], [82.74, 3.45, 81.29], [52.79, 50.88, -12.72], [50.87, -27.17, -29.46],
    ]
)
GREYS = np.arange(9, 21)
COLOURS = np.r_[0:9, 21:30]
RESIDUAL_REACH = 35.0
RESIDUAL_NOISE = 1.0

GAPS = [
    (390.0, 2580.5, [222, 358, 497, 636, 776, 914, 1056, 1197, 1336, 1478, 1616, 1757]),
    (825.0, 2578.5, [17, 157, 296, 435, 593]),
    (825.0, 2576.0, [1172, 1318, 1463, 1602, 1744]),
    (1250.0, 2574.0, [44, 186, 322, 464, 607, 748, 887, 1027, 1168, 1308, 1446, 1590]),
]
PATCHES = np.array([(x + (a + b) / 8, y) for x, y, edges in GAPS for a, b in zip(edges, edges[1:])])


def load(page):
    return cv2.cvtColor(cv2.imread(str(FOLDER / f"{page}.jpg")), cv2.COLOR_BGR2RGB)


def _read(rgb, centres, half=(8, 13)):
    areas = [rgb[int(y) - half[1] : int(y) + half[1] + 1, int(x) - half[0] : int(x) + half[0] + 1].reshape(-1, 3) for x, y in centres]
    return np.array([np.median(a, 0) for a in areas]), np.array([a.std(0).max() for a in areas])


def _moved(dx, dy, turn, stretch):
    middle = PATCHES.mean(0)
    c, s = np.cos(turn / 1000), np.sin(turn / 1000)
    return (PATCHES - middle) * (1 + stretch / 1000) @ np.array([[c, s], [-s, c]]) + middle + (dx, dy)


def read_target(rgb):
    expected = color.encode(np.clip(color.lab_to_linear(CERTIFIED), 0, 1))
    limit = np.array(rgb.shape[1::-1]) - 15

    def cost(p):
        centres = _moved(*p)
        if (centres < 15).any() or (centres > limit).any():
            return 1e3
        level, spread = _read(rgb, centres)
        return float(np.abs(level - expected).mean() + 0.5 * spread.mean())

    start = min(((dx, dy, 0, 0) for dy in range(-90, 91, 9) for dx in range(-120, 121, 9)), key=cost)
    simplex = [start] + [tuple(v + 6 * (i == k) for i, v in enumerate(start)) for k in range(4)]
    done = minimize(cost, start, method="Nelder-Mead", options={"initial_simplex": simplex, "xatol": 0.2, "fatol": 0.01, "maxiter": 600})
    return _read(rgb, _moved(*done.x))


def _through_greys(level, target):
    order = np.argsort(level)
    x, y = level[order], target[order]
    x, y = np.r_[0, x, 255], np.r_[0, y, y[-1] + (y[-1] - y[-2]) / max(x[-1] - x[-2], 1) * (255 - x[-1])]
    keep = np.r_[True, np.diff(x) > 1e-6]
    curve = PchipInterpolator((x[keep] / 255) ** 2.2, y[keep])
    return lambda v: curve((np.clip(v, 0, 255) / 255) ** 2.2)


def _alike(a, b):
    return np.exp(-((a[:, None] - b[None]) ** 2 @ np.array([0.6, 1, 1])) / (2 * RESIDUAL_REACH**2))


class Page:
    def __init__(self, level, use=None):
        use = np.arange(30) if use is None else np.asarray(use)
        xyz = color.lab_to_xyz(CERTIFIED)
        greys = np.array([i for i in GREYS if i in use])
        chroma = np.hypot(CERTIFIED[use, 1], CERTIFIED[use, 2])
        weight = np.stack([np.ones(len(use)), 1 / (1 + 0.03 * chroma), 1 / (1 + 0.03 * chroma)], -1)
        self.matrix = color.RGB_TO_XYZ
        for _ in range(12):
            wanted = xyz[greys] @ np.linalg.inv(self.matrix).T
            self.curves = [_through_greys(level[greys, c], wanted[:, c]) for c in range(3)]
            linear = self(level)[use]
            gap = lambda p: ((color.xyz_to_lab(np.clip(linear @ p.reshape(3, 3).T, 1e-6, None)) - CERTIFIED[use]) * weight).ravel()
            self.matrix = least_squares(gap, self.matrix.ravel()).x.reshape(3, 3)
        self.seen = self._through_matrix(self(level)[use])
        self.pull = np.linalg.solve(_alike(self.seen, self.seen) + RESIDUAL_NOISE * np.eye(len(use)), self.seen - CERTIFIED[use])

    def __call__(self, level):
        level = np.asarray(level, float)
        return np.stack([self.curves[c](level[..., c]) for c in range(3)], -1)

    def _through_matrix(self, linear):
        return color.xyz_to_lab(np.clip(np.atleast_2d(linear) @ self.matrix.T, 1e-6, None))

    def lab(self, linear):
        found = self._through_matrix(linear)
        return found - _alike(found, self.seen) @ self.pull


def first_plate(page):
    known, plate = PLATE_AT_PAGE["first album" if page <= LAST_PAGE_OF_FIRST_ALBUM else "second album"]
    return plate + 2 * (page - known)


def measure(page):
    rgb = load(page)
    level, _ = read_target(rgb)
    fit = Page(level)
    error = color.delta_e(fit.lab(fit(level)), CERTIFIED)
    held = [float(color.delta_e(p.lab(p(level[k]))[0], CERTIFIED[k])) for k in COLOURS for p in [Page(level, [i for i in range(30) if i != k])]]
    h, w = rgb.shape[:2]
    plate = first_plate(page)
    lines = frames.line_map(rgb, 17)
    out = {}
    for number, window in ((plate, (300, 200, w - 150, int(0.40 * h))), (plate + 1, (300, int(0.48 * h), w - 150, int(0.80 * h)))):
        placed = frames.find(rgb, frames.PAIR, window, 0.71, lines)
        for position, box in swatches.CHIPS["pair"].items():
            sample = swatches.measure(rgb, swatches.corners(placed, swatches.inset(box, 0.15)), fit)
            out[f"pair-{number}-{position}"] = {"lab": np.round(fit.lab(sample.linear)[0], 2).tolist(), "unevenness": round(sample.unevenness, 1), "quad": np.round(sample.quad, 1).tolist()}
    return {"page": page, "target_mean": round(float(error.mean()), 2), "target_max": round(float(error.max()), 2), "held_out_mean": round(float(np.mean(held)), 2), "chips": out}
