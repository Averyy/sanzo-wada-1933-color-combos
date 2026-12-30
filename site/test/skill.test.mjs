import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { contrast, deltaE, library, toLab } from "../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";

const COMMAND = fileURLToPath(new URL("../../plugin/skills/sanzo-wada-colors/scripts/pick.mjs", import.meta.url));
const run = (...options) => spawnSync("node", [COMMAND, ...options], { encoding: "utf8" });
const table = name => readFileSync(new URL(`../../plugin/skills/sanzo-wada-colors/references/${name}.csv`, import.meta.url), "utf8");
const { combinations } = library(table("colors"), table("combinations"));
const pick = (...options) => JSON.parse(run(...options, "--json").stdout);

test("color distance agrees with the published CIEDE2000 examples", () => {
  const examples = [
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 2.5, 0], [50, 0, -2.5], 4.3065],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
  ];
  for (const [a, b, expected] of examples) assert.ok(Math.abs(deltaE(a, b) - expected) < 0.0001, `${a} and ${b}`);
});

test("a brand color takes the place of the closest paint, also in every contrast", () => {
  const { closest, results } = pick("--near", "#0E7C66");
  assert.equal(closest[0].id, "diamine-green");
  assert.equal(results[0].your_color_replaces, "diamine-green");
  for (const { id, colors, your_color_replaces, readable, large_text_only } of results) {
    const used = colors.map(c => (c.id === your_color_replaces ? "#0E7C66" : c.hex));
    assert.equal(used.filter(hex => hex === "#0E7C66").length, 1, id);
    for (const pair of [...readable, ...large_text_only]) assert.ok(pair.added || pair.colors.every(hex => used.includes(hex)), id);
  }
});

test("no combination is left out while another just as close is shown", () => {
  const { results } = pick("--near", "#777777", "--limit", "436");
  const shown = new Set(results.map(c => c.id));
  const distance = c => Math.min(...c.colors.map(k => deltaE(toLab("#777777"), toLab(k.hex))));
  const farthest = Math.max(...results.map(distance));
  assert.deepEqual(combinations.filter(c => !shown.has(c.id) && distance(c) <= farthest).map(c => c.id), []);
  assert.ok(pick("--near", "#777777", "--text", "--limit", "436").results.every(c => shown.has(c.id)));
});

test("a color far from every paint gets a short answer, not the whole book", () => {
  assert.ok(pick("--near", "#FFFFFF").total < 50);
});

test("a month gives its six cards, a family and a number of colors are kept", () => {
  const july = pick("--month", "july").results;
  assert.equal(july.length, 6);
  assert.ok(july.every(c => c.month === 7));
  const found = pick("--family", "teal", "--colors", "3", "--limit", "50").results;
  assert.ok(found.length > 0 && found.every(c => c.colors.length === 3));
});

test("colors called readable really are", () => {
  const { results } = pick("--text", "--limit", "436");
  assert.ok(results.length > 100);
  for (const { id, colors, readable } of results) {
    const own = readable.filter(pair => !pair.added);
    assert.ok(own.length > 0, id);
    for (const pair of own) {
      assert.ok(pair.colors.every(hex => colors.some(c => c.hex === hex)), id);
      assert.ok(contrast(...pair.colors) >= 4.5, id);
    }
  }
});

test("a wrong request says what to do instead", () => {
  const wrong = run("--with", "lilak");
  assert.equal(wrong.status, 1);
  assert.match(run("--with", "eugenia red").stderr, /eugenia-red-hisame/);
  assert.match(run("--near", "teal").stderr, /hex/);
});
