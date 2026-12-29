import json

import numpy as np

from wada import calibrate, catalogue, measure

ANCHORED = {"a-boxed", "b-cased"}


def stored(name):
    return json.loads((catalogue.DATA / f"{name}.json").read_text())


def measure_everything():
    readings = measure.read_charts()
    measure.write("charts", readings)
    curve_of = {copy: found[0] for copy, found in measure.curves(readings).items()}
    rows = measure.sample_all(curve_of)
    measure.write("chips", rows)
    reference = measure.board_reference(rows, curve_of["b-cased"])
    measure.write("board", {"copy": "b-cased", "linear": np.round(reference, 6).tolist()})


def solve():
    readings, rows = stored("charts"), stored("chips")
    found = measure.curves(readings)
    factor, report = measure.corrections(rows, np.array(stored("board")["linear"]))
    paints = measure.paints(rows, np.array([r["linear"] for r in rows]) * factor)
    cameras = {c.id: c.camera for c in catalogue.COPIES.values()}
    model = calibrate.fit_model(paints, {copy: v[2] for copy, v in found.items()}, cameras, ANCHORED)
    content = {
        "grey_levels": {copy: np.round(v[0].levels, 3).tolist() for copy, v in found.items()},
        "corrections": report,
        "model": model.as_json(),
    }
    (catalogue.DATA / "calibration.json").write_text(json.dumps(content, indent=1) + "\n")


class Calibration:
    def __init__(self):
        content = stored("calibration")
        self.model = calibrate.Model.from_json(content["model"])
        self.curves = {copy: calibrate.ToneCurve.fit(levels) for copy, levels in content["grey_levels"].items()}
        self.rows = stored("chips")
        self.factor, _ = measure.corrections(self.rows, np.array(stored("board")["linear"]))
        self.linear = np.array([r["linear"] for r in self.rows]) * self.factor
        self.lab = np.empty_like(self.linear)
        for copy in catalogue.COPIES:
            mine = np.array([r["copy"] == copy for r in self.rows])
            self.lab[mine] = self.model.lab(copy, self.linear[mine])
        self.index = {(r["copy"], r["swatch"]): i for i, r in enumerate(self.rows)}

    def chip(self, copy, swatch):
        i = self.index.get((copy, swatch))
        return None if i is None else (self.rows[i], self.lab[i])

    def picture(self, copy, levels, factor):
        linear = self.curves[copy](levels.reshape(-1, 3)) * factor
        return self.model.true(copy, linear).reshape(levels.shape)
