from dataclasses import dataclass, field

import cv2
import numpy as np

STACK_HEIGHT = 2564.0
HEIGHT_TOLERANCE = 36.0
SHORTEST_MAIN = 1350.0
SHORTEST_ACCENT = 110.0


@dataclass(frozen=True)
class Stack:
    quads: tuple = field(repr=False)
    strength: tuple

    @property
    def heights(self):
        return tuple(float(q[2:, 1].mean() - q[:2, 1].mean()) for q in self.quads)


def _steps(profile, gap):
    out = np.zeros(len(profile))
    for y in range(gap, len(profile) - gap):
        out[y] = np.abs(np.median(profile[y : y + gap], 0) - np.median(profile[y - gap : y], 0)).max()
    return out


def _peaks(strength, floor, apart):
    order, taken = np.argsort(-strength), []
    for i in order:
        if strength[i] < floor:
            break
        if all(abs(i - j) >= apart for j in taken):
            taken.append(int(i))
    return sorted(taken)


def boundaries(rgb, band=(0.44, 0.56), span=(0.10, 0.94), scale=1.0, tolerance=HEIGHT_TOLERANCE):
    h, w = rgb.shape[:2]
    x0, x1 = int(band[0] * w), int(band[1] * w)
    y0, y1 = int(span[0] * h), int(span[1] * h)
    column = rgb[y0:y1, x0:x1].astype(np.float32)
    third = (x1 - x0) // 3
    strength = np.median([_steps(np.median(column[:, i * third : (i + 1) * third], axis=1), 14) for i in range(3)], axis=0)
    cuts = _peaks(strength, 5.0, int(112 * scale))
    power = {y: float(strength[y]) for y in cuts}
    total = STACK_HEIGHT * scale
    ends = [
        (min(power[a], power[b], 40.0) - 0.5 * abs(b - a - total), a, b)
        for a in cuts
        for b in cuts
        if abs(b - a - total) <= tolerance * scale
    ]
    if not ends:
        raise ValueError("no pair of cuts matches the height of the stack")
    _, top, bottom = max(ends)
    inner = [y for y in cuts if top + SHORTEST_MAIN * scale < y < bottom - SHORTEST_ACCENT * scale and power[y] >= 12]
    return [y + y0 for y in (top, *inner, bottom)], [power[y] for y in (top, *inner, bottom)]


def _line(rgb, a, b, normal, reach, depth=7):
    a, b, normal = (np.asarray(v, float) for v in (a, b, normal))
    t = np.linspace(0.08, 0.92, 48)
    offsets = np.arange(-reach - depth, reach + depth + 1)
    grid = (a + t[:, None] * (b - a))[:, None] + offsets[None, :, None] * normal
    v = cv2.remap(rgb.astype(np.float32), grid[..., 0].astype(np.float32), grid[..., 1].astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    total = np.cumsum(np.pad(v, ((0, 0), (1, 0), (0, 0))), axis=1)
    inside = np.arange(depth, v.shape[1] - depth)
    before = (total[:, inside] - total[:, inside - depth]) / depth
    after = (total[:, inside + depth] - total[:, inside]) / depth
    jump = np.abs(after - before).max(2)
    best = jump.argmax(1)
    shift, power = offsets[inside][best] - 0.5, jump.max(1)
    keep = power > max(5.0, 0.4 * np.median(power))
    if keep.sum() < 10:
        return np.zeros(2), 0.0
    fit = np.array([0.0, np.median(shift[keep])])
    for _ in range(12):
        gap = np.abs(shift - np.polyval(fit, t))
        good = keep & (gap <= max(2.5, 2.0 * np.median(gap[keep])))
        if good.sum() < 6:
            break
        fit = np.polyfit(t[good], shift[good], 1)
    return np.array([np.polyval(fit, 0.0), np.polyval(fit, 1.0)]), float(good.mean())


def _cross(p, q, r, s):
    d, e = q - p, s - r
    k = np.linalg.solve(np.column_stack([d, -e]), r - p)
    return p + k[0] * d


def _sides(rgb, cuts, left, right, scale, widths=(640.0, 705.0), reach=90, depth=7):
    segments = [(y, min(y + 260 * scale, cuts[1])) for y in np.arange(cuts[0], cuts[1] - 120 * scale, 260 * scale)] + list(zip(cuts[1:], cuts[2:]))
    lo, hi = int(left - reach * scale), int(right + reach * scale)
    rows, middles = [], []
    for y0, y1 in segments:
        inset = 0.18 * (y1 - y0)
        profile = np.median(rgb[int(y0 + inset) : int(y1 - inset), lo:hi].astype(np.float32), axis=0)
        total = np.cumsum(np.pad(profile, ((1, 0), (0, 0))), axis=0)
        x = np.arange(depth, len(profile) - depth)
        jump = np.abs((total[x + depth] - total[x]) - (total[x] - total[x - depth])).max(1) / depth
        rows.append(np.minimum(jump / 25.0, 1.0))
        middles.append((y0 + y1) / 2)
    rows, middles = np.array(rows), np.array(middles)
    pivot, best = (cuts[0] + cuts[-1]) / 2, None
    grid = np.arange(rows.shape[1])
    for slope in np.arange(-0.024, 0.0241, 0.002):
        moved = np.stack([np.interp(grid + slope * (m - pivot), grid, r, left=0, right=0) for r, m in zip(rows, middles)])
        score = cv2.GaussianBlur(moved.mean(0)[None].astype(np.float32), (7, 1), 0)[0]
        for width in np.arange(widths[0] * scale, widths[1] * scale, 2.0):
            w = int(round(width))
            pair = score[:-w] + score[w:]
            k = int(pair.argmax())
            if best is None or pair[k] > best[0]:
                best = (float(pair[k]), slope, k + lo + depth, k + w + lo + depth)
    _, slope, x0, x1 = best
    return lambda y: (x0 + slope * (y - pivot), x1 + slope * (y - pivot))


def find(rgb, left=0.363, right=0.642, scale=1.0, band=(0.44, 0.56), span=(0.10, 0.94), reach=90, tolerance=HEIGHT_TOLERANCE):
    w = rgb.shape[1]
    cuts, strength = boundaries(rgb, band, span, scale, tolerance)
    side = _sides(rgb, cuts, left * w, right * w, scale, reach=reach)
    level = []
    for y in cuts:
        x0, x1 = side(y)
        a, b = np.array([x0 + 40 * scale, y]), np.array([x1 - 40 * scale, y])
        move, share = _line(rgb, a, b, (0, 1), int(16 * scale))
        trusted = share > 0.3 and abs(move[1] - move[0]) < 16 * scale
        level.append((a + (0, move[0]), b + (0, move[1])) if trusted else (a, b))
    quads = []
    for (a, b), (c, d) in zip(level, level[1:]):
        y0, y1 = (a[1] + b[1]) / 2, (c[1] + d[1]) / 2
        edges = []
        for k in (0, 1):
            top, bottom = np.array([side(y0)[k], y0]), np.array([side(y1)[k], y1])
            move, share = _line(rgb, top, bottom, (1, 0), int(12 * scale))
            edges.append((top + (move[0], 0), bottom + (move[1], 0)) if share > 0.3 else (top, bottom))
        (p, q), (r, s) = edges
        quads.append(np.array([_cross(a, b, p, q), _cross(a, b, r, s), _cross(c, d, r, s), _cross(c, d, p, q)]))
    return Stack(tuple(quads), tuple(strength))
