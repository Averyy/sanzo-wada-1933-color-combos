import json
import re
import zipfile

import numpy as np

from wada import catalogue

FOLDER = catalogue.SOURCES / "chromaxion"
GREY_SCALES = {"Kodak, 1989": "Kodak_Gray_Scale_1989-06", "Tiffen, 2000": "Kodak_Gray_Scale_2000"}

OBSERVER = np.array(
    [
        [0.001368, 0.000039, 0.006450], [0.004243, 0.000120, 0.020050], [0.014310, 0.000396, 0.067850], [0.043510, 0.001210, 0.207400],
        [0.134380, 0.004000, 0.645600], [0.283900, 0.011600, 1.385600], [0.348280, 0.023000, 1.747060], [0.336200, 0.038000, 1.772110],
        [0.290800, 0.060000, 1.669200], [0.195360, 0.090980, 1.287640], [0.095640, 0.139020, 0.812950], [0.032010, 0.208020, 0.465180],
        [0.004900, 0.323000, 0.272000], [0.009300, 0.503000, 0.158200], [0.063270, 0.710000, 0.078250], [0.165500, 0.862000, 0.042160],
        [0.290400, 0.954000, 0.020300], [0.433450, 0.994950, 0.008750], [0.594500, 0.995000, 0.003900], [0.762100, 0.952000, 0.002100],
        [0.916300, 0.870000, 0.001650], [1.026300, 0.757000, 0.001100], [1.062200, 0.631000, 0.000800], [1.002600, 0.503000, 0.000340],
        [0.854450, 0.381000, 0.000190], [0.642400, 0.265000, 0.000050], [0.447900, 0.175000, 0.000020], [0.283500, 0.107000, 0.000000],
        [0.164900, 0.061000, 0.000000], [0.087400, 0.032000, 0.000000], [0.046770, 0.017000, 0.000000], [0.022700, 0.008210, 0.000000],
        [0.011359, 0.004102, 0.000000], [0.005790, 0.002091, 0.000000], [0.002899, 0.001047, 0.000000], [0.001440, 0.000520, 0.000000],
        [0.000690, 0.000249, 0.000000], [0.000332, 0.000120, 0.000000], [0.000166, 0.000060, 0.000000], [0.000083, 0.000030, 0.000000],
        [0.000042, 0.000015, 0.000000],
    ]
)
WAVELENGTHS = np.arange(380, 781, 10)


def read(name):
    with zipfile.ZipFile(FOLDER / f"{name}.txt.zip") as archive:
        inside = [i for i in archive.namelist() if i.endswith(".txt") and not i.startswith("__MACOSX")]
        text = archive.read(inside[0]).decode("utf-8", "replace")
    found = []
    for block in re.findall(r"BEGIN_DATA\r?\n(.*?)END_DATA", text, re.S):
        for token in re.findall(r'"[^"]*"|[^\s"]+', block):
            if token.startswith('"'):
                if not found or found[-1][1]:
                    found.append(([], []))
                found[-1][0].append(token.strip('"'))
            else:
                found[-1][1].append(float(token))
    return [(" ".join(filter(None, ids)), np.array(values).reshape(-1, 2)) for ids, values in found]


def lab(spectrum):
    light = dict(read("CIE_Illuminants_5_nm"))["Illuminant D50"][::2, 1]
    table = OBSERVER * light[:, None]
    white = table.sum(0)
    ratio = (table * np.interp(WAVELENGTHS, spectrum[:, 0], spectrum[:, 1])[:, None]).sum(0) / white
    f = np.where(ratio > 216 / 24389, np.cbrt(ratio), (24389 / 27 * ratio + 16) / 116)
    return np.array([116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])])


def write_grey_scales():
    measured = {name: [np.round(lab(s), 2).tolist() for _, s in read(file)] for name, file in GREY_SCALES.items()}
    lines = ",\n".join(f"{json.dumps(name)}: {json.dumps(steps)}" for name, steps in measured.items())
    (catalogue.DATA / "greys.json").write_text("{\n" + lines + "\n}\n")


def _plain(name):
    return re.sub("[^a-z]", "", name.lower().replace("grey", "gray").replace("ochre", "ocher"))


def write_ridgway():
    book = {}
    for name, spectrum in read("Ridgway_Color_Standards"):
        book.setdefault(_plain(name), []).append((name, lab(spectrum)))
    lines = []
    for colour in catalogue.load("names"):
        same = book.get(_plain(colour["ridgway"] or colour["english"]))
        if same:
            entry = {"name": same[0][0], "lab": np.round(np.mean([v for _, v in same], axis=0), 2).tolist()}
            lines.append(f"{json.dumps(colour['id'])}: {json.dumps(entry)}")
    (catalogue.DATA / "ridgway.json").write_text("{\n" + ",\n".join(lines) + "\n}\n")
