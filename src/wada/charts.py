from dataclasses import dataclass

import cv2
import numpy as np

SOLIDS = {
    "yellow": lambda r, g, b: (r > 190) & (g > 180) & (b < 110),
    "cyan": lambda r, g, b: (r < 90) & (g > 100) & (b > 185),
    "green": lambda r, g, b: (r < 90) & (g > 100) & (b < 140) & (g - b > 15),
    "magenta": lambda r, g, b: (r > 180) & (g < 80) & (b > 80) & (b < 165),
}


@dataclass(frozen=True)
class Patch:
    name: str
    x: float
    y: float
    half_w: float
    half_h: float


def _strip(prefix, first, edges, x_top, x_bottom, half_w):
    top, bottom = edges[0], edges[-1]
    out = []
    for i, (a, b) in enumerate(zip(edges, edges[1:])):
        y = (a + b) / 2
        x = x_top + (x_bottom - x_top) * (y - top) / (bottom - top)
        out.append(Patch(f"{prefix}{first + i:02d}", x, y, half_w, (b - a) * 0.30))
    return out


def _column(rows, x_top, x_bottom, half_w, y0, y1, suffix):
    out = []
    for name, a, b in rows:
        y = (a + b) / 2
        x = x_top + (x_bottom - x_top) * (y - y0) / (y1 - y0)
        out.append(Patch(f"{name}{suffix}", x, y, half_w, (b - a) * 0.33))
    return out


CUT_UPPER = [("blue", 102, 338), ("cyan", 340, 576), ("green", 578, 816), ("yellow", 819, 1056), ("red_a", 1058, 1182)]
CUT_LOWER = [("red_b", 103, 218), ("magenta", 221, 458), ("white", 461, 697), ("three", 700, 940), ("black", 942, 1185)]
WHOLE = [
    ("blue", 113, 271), ("cyan", 274, 428), ("green", 431, 577), ("yellow", 580, 735), ("red", 740, 887),
    ("magenta", 890, 1051), ("white", 1054, 1208), ("three", 1210, 1365), ("black", 1370, 1505),
]

LAYOUTS = {
    "cut": (
        _strip("g", 0, [97, 221, 331, 433, 544, 650, 756, 863, 968, 1075, 1185], 636.5, 622, 36)
        + _strip("g", 10, [100, 209, 317, 424, 530, 636, 743, 850, 956, 1063, 1185], 748.5, 737, 36)
        + _column(CUT_UPPER, 847, 837.5, 26, 102, 1182, "")
        + _column(CUT_UPPER, 929.5, 924, 24, 102, 1182, "_tint")
        + _column(CUT_LOWER, 1013.5, 1009.5, 26, 103, 1185, "")
        + _column(CUT_LOWER, 1100, 1098, 26, 103, 1185, "_tint")
    ),
    "whole": (
        _strip("g", 10, [104, 245, 387, 528, 670, 811, 952, 1095, 1237, 1379, 1527], 886.5, 875.5, 100)
        + _strip("g", 0, [108, 253, 399, 540, 684, 826, 967, 1108, 1249, 1391, 1532], 1197, 1182.5, 100)
        + _column(WHOLE, 226, 221, 80, 113, 1505, "")
        + _column(WHOLE, 474, 468, 80, 113, 1505, "_tint")
    ),
}

ANCHORS = ("cyan", "green", "yellow", "magenta")


def find_solids(rgb):
    f = 0.25
    small = cv2.resize(rgb, None, fx=f, fy=f, interpolation=cv2.INTER_AREA).astype(np.int16)
    r, g, b = small[..., 0], small[..., 1], small[..., 2]
    found = {}
    for name, rule in SOLIDS.items():
        mask = rule(r, g, b).astype(np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        n, _, stats, cent = cv2.connectedComponentsWithStats(mask)
        best = None
        for k in range(1, n):
            x, y, w, h, area = stats[k]
            if area > 300 and area > 0.75 * w * h and (best is None or area > best[0]):
                best = (area, (x + w / 2) / f, (y + h / 2) / f)
        if best:
            found[name] = best[1:]
    return found


def locate(rgb, layout):
    patches = {p.name: p for p in LAYOUTS[layout]}
    found = find_solids(rgb)
    names = [n for n in ANCHORS if n in found]
    if len(names) < 3:
        return None
    src = np.array([[patches[n].x, patches[n].y] for n in names], float)
    dst = np.array([found[n] for n in names], float)
    a, b = src - src.mean(0), dst - dst.mean(0)
    za, zb = a[:, 0] + 1j * a[:, 1], b[:, 0] + 1j * b[:, 1]
    k = (np.conj(za) @ zb) / (np.conj(za) @ za)
    resid = np.abs(zb - k * za).max()
    c = complex(*dst.mean(0)) - k * complex(*src.mean(0))
    return k, c, resid, names


PIECES = {
    "cut": [
        [f"g{i:02d}" for i in range(10)],
        [f"g{i:02d}" for i in range(10, 20)],
        [n + t for n, _, _ in CUT_UPPER for t in ("", "_tint")],
        [n + t for n, _, _ in CUT_LOWER for t in ("", "_tint")],
    ],
    "whole": [
        [f"g{i:02d}" for i in range(10)],
        [f"g{i:02d}" for i in range(10, 20)],
        [n + t for n, _, _ in WHOLE for t in ("", "_tint")],
    ],
}


def _roughness(img, centres, axis_x, axis_y, grid):
    pts = centres[:, None] + grid[..., 0] * axis_x + grid[..., 1] * axis_y
    v = cv2.remap(img, pts.real.astype(np.float32), pts.imag.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return float(np.minimum(v.std(axis=1).max(axis=1), 25).sum())


def _refine(img, patches, k, c, reach):
    cv2.setNumThreads(1)
    centres = np.array([k * complex(p.x, p.y) + c for p in patches])
    u = np.linspace(-1, 1, 9)
    gx, gy = np.meshgrid(u, u)
    grid = np.stack([np.outer([p.half_w * 1.3 for p in patches], gx.ravel()), np.outer([p.half_h * 1.45 for p in patches], gy.ravel())], -1)
    mid = centres.mean()
    best = (np.inf, 0j, 0.0)
    for turn in np.radians(np.arange(-1.0, 1.01, 0.5)):
        rot = np.exp(1j * turn)
        moved = mid + (centres - mid) * rot
        for dx in range(-reach, reach + 1, 6):
            for dy in range(-reach, reach + 1, 6):
                r = _roughness(img, moved + complex(dx, dy), k * rot, 1j * k * rot, grid)
                best = min(best, (r, complex(dx, dy), turn), key=lambda t: t[0])
    _, d0, t0 = best
    for turn in t0 + np.radians(np.arange(-0.4, 0.41, 0.2)):
        rot = np.exp(1j * turn)
        moved = mid + (centres - mid) * rot
        for dx in range(-4, 5, 2):
            for dy in range(-4, 5, 2):
                d = d0 + complex(dx, dy)
                r = _roughness(img, moved + d, k * rot, 1j * k * rot, grid)
                best = min(best, (r, d, turn), key=lambda t: t[0])
    _, d, turn = best
    rot = np.exp(1j * turn)
    return mid + (centres - mid) * rot + d, k * rot, d, float(np.degrees(turn))


def _sample(rgb, p, z0, k):
    corners = [z0 + k * complex(sx * p.half_w, sy * p.half_h) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    xs, ys = sorted(z.real for z in corners), sorted(z.imag for z in corners)
    x0, x1 = int(np.ceil(xs[1])), int(np.floor(xs[2]))
    y0, y1 = int(np.ceil(ys[1])), int(np.floor(ys[2]))
    px = rgb[y0:y1, x0:x1].reshape(-1, 3).astype(float)
    mid = np.median(px, axis=0)
    return {
        "box": (x0, y0, x1, y1),
        "median": mid,
        "mean": px[(np.abs(px - mid) < 25).all(axis=1)].mean(axis=0),
        "std": px.std(axis=0),
        "clipped": ((px <= 1) | (px >= 254)).mean(axis=0),
    }


def read(rgb, layout, reach=48):
    placed = locate(rgb, layout)
    if placed is None:
        return None
    k, c, resid, _ = placed
    by_name = {p.name: p for p in LAYOUTS[layout]}
    img = cv2.GaussianBlur(rgb, (5, 5), 0).astype(np.float32)
    out, shifts = {}, []
    for names in PIECES[layout]:
        patches = [by_name[n] for n in names]
        centres, kr, d, turn = _refine(img, patches, k, c, reach)
        shifts.append((d.real, d.imag, turn))
        for p, z0 in zip(patches, centres):
            sample = _sample(rgb, p, z0, kr)
            if sample["std"].max() > 8:
                (z1,), k1, _, _ = _refine(img, [p], kr, z0 - kr * complex(p.x, p.y), 28)
                again = _sample(rgb, p, z1, k1)
                if again["std"].max() < sample["std"].max():
                    sample = again
            out[p.name] = sample
    return {"scale": abs(k), "angle": float(np.degrees(np.angle(k))), "residual_px": float(resid), "shifts": shifts, "patches": out}
