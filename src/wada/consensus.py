import numpy as np

from wada import color

CHIP_REACH = 5.0
COPY_REACH = 10.0
MOSTLY_CLIPPED = 0.80
COPY_SIGMA = 1.5
CHIP_SIGMA = 1.5
EVEN_LIGHT_BONUS = 1.1


def trust(clipped):
    return np.where(np.asarray(clipped, float) > MOSTLY_CLIPPED, 0.5, 1.0)


def copy_weight(chips, clipped, even_light):
    return float(trust(clipped)) * (EVEN_LIGHT_BONUS if even_light else 1.0) / (COPY_SIGMA**2 + CHIP_SIGMA**2 / chips)


def locate(labs, weights, reach):
    labs, weights = np.asarray(labs, float), np.asarray(weights, float)
    middles = [(labs[i] + labs[j]) / 2 for i in range(len(labs)) for j in range(i)] if len(labs) <= 6 else []
    at = np.array([np.average(labs, axis=0, weights=weights), np.median(labs, axis=0), *labs, *middles])
    mass, moving = np.zeros(len(at)), np.arange(len(at))
    for _ in range(60):
        near = np.maximum(1 - (color.delta_e(labs[None], at[moving, None]) / reach) ** 2, 0) ** 2 * weights
        mass[moving] = near.sum(1)
        alone = mass[moving] == 0
        moving, near = moving[~alone], near[~alone]
        if not len(moving):
            break
        moved = near @ labs / mass[moving, None]
        settled = np.abs(moved - at[moving]).max(1) < 1e-6
        at[moving] = moved
        moving = moving[~settled]
        if not len(moving):
            break
    best = 0
    for i in range(1, len(at)):
        if mass[i] > mass[best] + 1e-9:
            best = i
    return at[best]
