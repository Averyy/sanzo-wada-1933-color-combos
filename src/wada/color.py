import numpy as np
from scipy.optimize import minimize

D50 = np.array([0.96422, 1.0, 0.82521])
D65 = np.array([0.95047, 1.0, 1.08883])
BRADFORD = np.array([[0.8951, 0.2664, -0.1614], [-0.7502, 1.7135, 0.0367], [0.0389, -0.0685, 1.0296]])
SRGB_XY = ((0.64, 0.33), (0.30, 0.60), (0.15, 0.06))
KAPPA, EPSILON = 24389 / 27, 216 / 24389
OKLAB_CONES = np.array([[0.8189330101, 0.3618667424, -0.1288597137], [0.0329845436, 0.9293118715, 0.0361456387], [0.0482003018, 0.2643662691, 0.6338517070]])
OKLAB_AXES = np.array([[0.2104542553, 0.7936177850, -0.0040720468], [1.9779984951, -2.4285922050, 0.4505937099], [0.0259040371, 0.7827717662, -0.8086757660]])


def primaries_matrix(xy, white):
    columns = np.array([[x / y, 1.0, (1 - x - y) / y] for x, y in xy]).T
    return columns * np.linalg.solve(columns, white)


def adaptation(source, target):
    s, t = BRADFORD @ source, BRADFORD @ target
    return np.linalg.solve(BRADFORD, np.diag(t / s) @ BRADFORD)


RGB_TO_XYZ = adaptation(D65, D50) @ primaries_matrix(SRGB_XY, D65)
XYZ_TO_RGB = np.linalg.inv(RGB_TO_XYZ)


def decode(level):
    v = np.asarray(level, float) / 255
    return np.where(v <= 0.04045, v / 12.92, ((np.maximum(v, 0) + 0.055) / 1.055) ** 2.4)


def encode(linear):
    v = np.asarray(linear, float)
    return 255 * np.where(v <= 0.0031308, 12.92 * v, 1.055 * np.maximum(v, 1e-12) ** (1 / 2.4) - 0.055)


def xyz_to_lab(xyz):
    t = np.asarray(xyz, float) / D50
    f = np.where(t > EPSILON, np.cbrt(np.maximum(t, 0)), (KAPPA * t + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def lab_to_xyz(lab):
    lab = np.asarray(lab, float)
    y = (lab[..., 0] + 16) / 116
    f = np.stack([y + lab[..., 1] / 500, y, y - lab[..., 2] / 200], -1)
    return np.where(f**3 > EPSILON, f**3, (116 * f - 16) / KAPPA) * D50


def density_to_lightness(density):
    return xyz_to_lab(10.0 ** -np.asarray(density, float)[..., None] * D50)[..., 0]


def linear_to_lab(linear):
    return xyz_to_lab(np.asarray(linear, float) @ RGB_TO_XYZ.T)


def lab_to_linear(lab):
    return lab_to_xyz(lab) @ XYZ_TO_RGB.T


def lab_to_lch(lab):
    lab = np.asarray(lab, float)
    return np.stack([lab[..., 0], np.hypot(lab[..., 1], lab[..., 2]), np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360], -1)


def lab_to_oklch(lab):
    cone = np.cbrt(OKLAB_CONES @ (adaptation(D50, D65) @ lab_to_xyz(lab)))
    lightness, a, b = OKLAB_AXES @ cone
    return [round(float(v), n) for v, n in ((lightness, 4), (np.hypot(a, b), 4), (np.degrees(np.arctan2(b, a)) % 360, 1))]


def lab_to_srgb(lab):
    lab = np.asarray(lab, float)
    clipped = np.clip(encode(np.clip(lab_to_linear(lab), 0, 1)), 0, 255)
    if in_srgb(lab):
        return clipped
    paler = lab * (1, 0, 0) + lab * (0, 1, 1) * np.linspace(0, 1, 101)[:, None]
    inside = [c for c in paler if in_srgb(c)]
    starts = [clipped] + ([np.clip(encode(np.clip(lab_to_linear(inside[-1]), 0, 1)), 0, 255)] if inside else [])
    miss = lambda level: float(delta_e(linear_to_lab(decode(np.clip(level, 0, 255)))[None], lab[None])[0])
    tried = [minimize(miss, s, method="Nelder-Mead", bounds=[(0, 255)] * 3, options={"xatol": 0.05, "fatol": 1e-4, "maxiter": 2000}) for s in starts]
    return np.clip(min(tried, key=lambda r: r.fun).x, 0, 255)


def lab_to_hex(lab):
    return "#" + "".join(f"{v:02X}" for v in np.round(lab_to_srgb(lab)).astype(int))


def hex_to_lab(code):
    return linear_to_lab(decode([int(code[i : i + 2], 16) for i in (1, 3, 5)]))


def contrast(first, second):
    dark, light = sorted(float(decode([int(code[i : i + 2], 16) for i in (1, 3, 5)]) @ [0.2126, 0.7152, 0.0722]) for code in (first, second))
    return (light + 0.05) / (dark + 0.05)


def in_srgb(lab, tolerance=0.002):
    linear = lab_to_linear(lab)
    return bool(((linear >= -tolerance) & (linear <= 1 + tolerance)).all())


def delta_e(a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    l1, a1, b1 = np.moveaxis(a, -1, 0)
    l2, a2, b2 = np.moveaxis(b, -1, 0)
    c_mean = (np.hypot(a1, b1) + np.hypot(a2, b2)) / 2
    g = 0.5 * (1 - np.sqrt(c_mean**7 / (c_mean**7 + 25.0**7)))
    p1, p2 = a1 * (1 + g), a2 * (1 + g)
    c1, c2 = np.hypot(p1, b1), np.hypot(p2, b2)
    h1, h2 = np.degrees(np.arctan2(b1, p1)) % 360, np.degrees(np.arctan2(b2, p2)) % 360
    grey = c1 * c2 == 0
    dh = (h2 - h1 + 180) % 360 - 180
    dh = np.where(grey, 0, dh)
    dl, dc, dhh = l2 - l1, c2 - c1, 2 * np.sqrt(c1 * c2) * np.sin(np.radians(dh / 2))
    lm, cm = (l1 + l2) / 2, (c1 + c2) / 2
    total = h1 + h2
    hm = np.where(grey, total, np.where(np.abs(h1 - h2) <= 180, total / 2, np.where(total < 360, total / 2 + 180, total / 2 - 180)))
    t = (
        1
        - 0.17 * np.cos(np.radians(hm - 30))
        + 0.24 * np.cos(np.radians(2 * hm))
        + 0.32 * np.cos(np.radians(3 * hm + 6))
        - 0.20 * np.cos(np.radians(4 * hm - 63))
    )
    rc = 2 * np.sqrt(cm**7 / (cm**7 + 25.0**7))
    rt = -np.sin(np.radians(60 * np.exp(-(((hm - 275) / 25) ** 2)))) * rc
    sl = 1 + 0.015 * (lm - 50) ** 2 / np.sqrt(20 + (lm - 50) ** 2)
    sc, sh = 1 + 0.045 * cm, 1 + 0.015 * cm * t
    return np.sqrt((dl / sl) ** 2 + (dc / sc) ** 2 + (dhh / sh) ** 2 + rt * (dc / sc) * (dhh / sh))
