from dataclasses import dataclass, field, replace

import cv2
import numpy as np

RECT = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
CROSS = np.array(
    [
        [0.232, 0], [0.770, 0], [0.770, 0.300], [1, 0.300], [1, 0.698], [0.770, 0.698],
        [0.770, 1], [0.232, 1], [0.232, 0.698], [0, 0.698], [0, 0.300], [0.232, 0.300],
    ],
    float,
)


@dataclass(frozen=True)
class Shape:
    name: str
    outline: np.ndarray = field(repr=False)
    width: float
    height: float


PAIR = Shape("pair", RECT, 1337.0, 669.0)
TRIPLE = Shape("triple", RECT, 1515.0, 571.0)
FOURFOLD = Shape("fourfold", CROSS, 1246.0, 967.0)


@dataclass(frozen=True)
class Placement:
    shape: Shape
    matrix: np.ndarray = field(repr=False)
    score: float
    support: tuple
    residual: float
    contrast: float

    def points(self, uv):
        uv = np.atleast_2d(np.asarray(uv, float))
        return uv @ self.matrix[:, :2].T + self.matrix[:, 2]

    @property
    def size(self):
        o, x, y = self.points([[0, 0], [1, 0], [0, 1]])
        return float(np.linalg.norm(x - o)), float(np.linalg.norm(y - o))

    @property
    def angle(self):
        o, x = self.points([[0, 0], [1, 0]])
        return float(np.degrees(np.arctan2(*(x - o)[::-1])))


def line_map(rgb, thickness=25):
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (thickness, thickness))
    return cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, kernel).astype(np.float32)


def _stencil(outline, w, h, angle):
    c, s = np.cos(np.radians(angle)), np.sin(np.radians(angle))
    pts = ((outline - 0.5) * (w, h)) @ np.array([[c, s], [-s, c]])
    size = np.ceil(np.abs(pts).max(0) * 2 + 12).astype(int)
    img = np.zeros((size[1], size[0]), np.float32)
    cv2.polylines(img, [np.round((pts + size / 2) * 16).astype(np.int32)], True, 1.0, 2, cv2.LINE_AA, 4)
    return img


def _coarse(lines, window, shape, scale, shrink):
    x0, y0, x1, y1 = window
    small = np.minimum(cv2.resize(lines[y0:y1, x0:x1], None, fx=1 / shrink, fy=1 / shrink, interpolation=cv2.INTER_AREA), 40)
    found = []
    for stretch in (0.985, 0.9925, 1.0, 1.0075):
        best = None
        for angle in np.arange(-2.0, 2.01, 0.5):
            w, h = shape.width * scale * stretch, shape.height * scale * stretch
            stencil = _stencil(shape.outline, w / shrink, h / shrink, angle)
            if stencil.shape[0] >= small.shape[0] or stencil.shape[1] >= small.shape[1]:
                continue
            _, score, _, at = cv2.minMaxLoc(cv2.matchTemplate(small, stencil, cv2.TM_CCOEFF_NORMED))
            if best is None or score > best[0]:
                centre = np.array([(at[0] + stencil.shape[1] / 2) * shrink + x0, (at[1] + stencil.shape[0] / 2) * shrink + y0])
                best = (float(score), centre, w, h, float(angle))
        if best:
            found.append(best)
    return found


def _edge_points(lines, matrix, outline, reach, spacing):
    uv, xy, normals, peaks, side = [], [], [], [], []
    for k, (a, b) in enumerate(zip(outline, np.roll(outline, -1, axis=0))):
        p, q = np.array([a, b]) @ matrix[:, :2].T + matrix[:, 2]
        length = np.linalg.norm(q - p)
        t = np.linspace(0.06, 0.94, max(8, int(length / spacing)))
        d = (q - p) / length
        n = np.array([-d[1], d[0]])
        offsets = np.arange(-reach, reach + 1)
        base = p + t[:, None] * (q - p)
        grid = base[:, None] + offsets[None, :, None] * n
        v = cv2.remap(lines, grid[..., 0].astype(np.float32), grid[..., 1].astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        v = cv2.GaussianBlur(v, (5, 1), 0)
        j = v.argmax(1)
        uv.append(a + t[:, None] * (b - a))
        xy.append(base + offsets[j][:, None] * n)
        normals.append(np.repeat(n[None], len(t), 0))
        peaks.append(v[np.arange(len(t)), j])
        side.append(np.full(len(t), k))
    return map(np.concatenate, (uv, xy, normals, peaks, side))


def _shift_inner(outline, matrix, normals, gap, strong, side):
    out = outline.copy()
    for axis in (0, 1):
        for value in np.unique(outline[:, axis]):
            if value in (0.0, 1.0):
                continue
            moves = []
            for k, (a, b) in enumerate(zip(outline, np.roll(outline, -1, axis=0))):
                if a[axis] == value and b[axis] == value:
                    pick = strong & (side == k)
                    if not pick.any():
                        continue
                    moves.append(np.median(gap[pick]) / (matrix[:, axis] @ normals[pick][0]))
            if moves:
                out[outline[:, axis] == value, axis] = value + float(np.clip(np.mean(moves), -0.02, 0.02))
    return out


def _polish(lines, start, outline, reach, spacing):
    matrix, sides = start, len(outline)
    needed = 3 if sides == 4 else 8
    rounds = (reach, max(6, reach // 2), max(5, reach // 4)) + ((max(5, reach // 4),) * 2 if sides > 4 else ())
    for turn, r in enumerate(rounds):
        uv, xy, n, peak, side = _edge_points(lines, matrix, outline, r, spacing)
        h = np.column_stack([uv, np.ones(len(uv))])
        lhs = np.vstack([np.column_stack([h * n[:, :1], h * n[:, 1:]]), np.eye(6)])
        rhs = np.concatenate([(xy * n).sum(1), matrix.ravel()])
        strong = peak > max(6.0, 0.35 * np.percentile(peak, 75))
        seen = np.array([strong[side == k].mean() >= 0.3 for k in range(sides)])
        if seen.sum() < needed:
            return None
        strong &= seen[side]
        weight = strong.astype(float)
        for _ in range(25):
            root = np.sqrt(np.concatenate([weight, np.ones(6)]))
            sol = np.linalg.lstsq(lhs * root[:, None], rhs * root, rcond=None)[0]
            gap = (rhs - lhs @ sol)[: len(uv)]
            weight = strong / np.maximum(1.0, np.abs(gap) / 1.5) ** 2
        matrix = sol.reshape(2, 3)
        if sides > 4 and turn < len(rounds) - 1:
            outline = _shift_inner(outline, matrix, n, gap, strong, side)
    err = np.abs(gap)
    fine = strong & (err < 6)
    support = tuple(round(float(fine[side == k].mean()), 2) for k in range(sides))
    return matrix, outline, support, float(np.median(err[strong])), float(np.median(peak[strong]))


def find(rgb, shape, window=None, scale=1.0, lines=None):
    cv2.setNumThreads(1)
    h, w = rgb.shape[:2]
    lines = line_map(rgb, 2 * int(12 * scale) + 1) if lines is None else lines
    best = None
    for score, centre, fw, fh, angle in _coarse(lines, window or (0, 0, w, h), shape, scale, max(2, round(4 * scale))):
        c, s = np.cos(np.radians(angle)), np.sin(np.radians(angle))
        linear = np.array([[c * fw, -s * fh], [s * fw, c * fh]])
        start = np.column_stack([linear, centre - linear @ (0.5, 0.5)])
        done = _polish(lines, start, shape.outline, int(round(32 * scale)), 12 * scale)
        if done is None:
            continue
        placed = Placement(replace(shape, outline=done[1]), done[0], score, *done[2:])
        if max(abs(placed.size[0] / (shape.width * scale) - 1), abs(placed.size[1] / (shape.height * scale) - 1)) > 0.03:
            continue
        if best is None or sum(placed.support) > sum(best.support):
            best = placed
    return best


def cut(rgb, placement, box, size):
    u0, v0, u1, v1 = box
    w, h = size
    src = placement.points([[u0, v0], [u1, v0], [u0, v1]]).astype(np.float32)
    dst = np.array([[0, 0], [w, 0], [0, h]], np.float32)
    m = cv2.getAffineTransform(src, dst)
    shrink = abs(np.linalg.det(m[:, :2])) < 0.5
    return cv2.warpAffine(rgb, m, (w, h), flags=cv2.INTER_AREA if shrink else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
