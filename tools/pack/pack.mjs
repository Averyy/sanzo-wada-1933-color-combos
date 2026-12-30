import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BLACK, FAR, LARGE, MONTHS, MOODS, TEXT, WHITE, contrast, cut, deltaE, library, readable, strongest, toLab } from "../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const PLUGIN = fileURLToPath(new URL("../../plugin/", import.meta.url));
const NAME = "sanzo-wada-colors";
const SKILL = join(PLUGIN, "skills", NAME);
const text = path => readFileSync(path, "utf8");
export const book = library(text(join(SKILL, "references/colors.csv")), text(join(SKILL, "references/combinations.csv")));

const table = (header, rows) => [header, header.map(() => "---"), ...rows].map(cells => `| ${cells.join(" | ")} |`).join("\n");
const value = ratio => cut(ratio).toFixed(1);

function colors() {
  const rows = book.colors.map(c => [c.id, c.english, `${c.japanese} ${c.reading}, ${c.meaning}`, c.family, c.hex, value(contrast(c.hex, WHITE)), value(contrast(c.hex, BLACK)), book.combinations.filter(k => k.colors.some(own => own.id === c.id)).map(k => k.id).join(" ")]);
  return `# The 171 colors\n\nThe two contrast columns are against White ${WHITE} and Black ${BLACK} from the same book. The last column has the ids of the combinations a color is in.\n\n${table(["Id", "Name", "Japanese", "Family", "Hex", "On White", "On Black", "Combinations"], rows)}\n`;
}

function combinations() {
  const pairs = (c, low, high) => readable(c, low).filter(p => p.ratio < high).slice(0, 5).map(p => `${p.colors.map(k => k.name).join(" + ")} ${value(p.ratio)}`).join(", ") || "none";
  const rows = book.combinations.map(c => [
    c.id,
    c.number ?? "",
    c.month ? MONTHS[c.month - 1] : "",
    c.colors.map(k => `${k.place ? `${k.place}: ` : ""}${k.english} ${k.hex}${k.share ? ` ${k.share}%` : ""}`).join(", "),
    strongest(c).join(" "),
    pairs(c, TEXT, Infinity),
    pairs(c, LARGE, TEXT),
  ]);
  return `# The 436 combinations\n\n"Number" is the number in the modern *A Dictionary of Color Combinations*. "Readable" lists up to five pairs of colors that are good for normal text (4.5:1 or more). "Large only" pairs are good for large text and icons (3:1 to 4.5:1). White is ${WHITE} and Black is ${BLACK}. A combination's own pairs come first.\n\n${table(["Id", "Number", "Month", "Colors", "Moods", "Readable", "Large only"], rows)}\n`;
}

function moods() {
  const parts = Object.keys(MOODS).map(mood => `## ${mood[0].toUpperCase()}${mood.slice(1)}\n\n${book.combinations.filter(c => strongest(c).includes(mood)).sort((a, b) => b.moods[mood] - a.moods[mood]).map(c => c.id).join(" ")}`);
  return `# Combinations by mood\n\nEach list has the fifth of the book that is strongest in a mood, the strongest first.\n\n${parts.join("\n\n")}\n`;
}

const STEP = 32;
const SAMPLES = [2, 9, 16, 23, 30];
const two = level => level.toString(16).toUpperCase().padStart(2, "0");

export function cell(hex) {
  return [1, 3, 5].map(at => (parseInt(hex[at], 16) & 14).toString(16).toUpperCase()).join("");
}

export function around(key) {
  const start = [...key].map(digit => parseInt(digit, 16) * 16);
  const seen = new Map();
  const gaps = [];
  for (const r of SAMPLES) for (const g of SAMPLES) for (const b of SAMPLES) {
    const lab = toLab(`#${two(start[0] + r)}${two(start[1] + g)}${two(start[2] + b)}`);
    const [best, gap] = book.colors.reduce((found, c) => { const d = deltaE(lab, c.lab); return d < found[1] ? [c, d] : found; }, [null, Infinity]);
    seen.set(best, (seen.get(best) ?? 0) + 1);
    gaps.push(gap);
  }
  gaps.sort((a, b) => a - b);
  const middle = gaps[Math.floor(gaps.length / 2)];
  return { paints: [...seen].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c]) => c), middle };
}

function nearest() {
  const keys = [];
  for (let r = 0; r < 256; r += STEP) for (let g = 0; g < 256; g += STEP) for (let b = 0; b < 256; b += STEP) keys.push([r, g, b].map(v => (v / 16).toString(16).toUpperCase()).join(""));
  const rows = keys.map(key => { const { paints, middle } = around(key); return [key, middle < FAR ? "close" : middle < 16 ? "same family" : "not close", paints.map(c => `${c.id} ${c.hex}`).join(", ")]; });
  return `# The closest paints for any color\n\nThe key has three characters. Take the first digit of each pair of the hex value, and make an odd digit one smaller (1 to 0, 3 to 2, 5 to 4, 7 to 6, 9 to 8, B to A, D to C, F to E). For #0E7C66 the first digits are 0, 7 and 6, so the key is 066. For #F4B942 they are F, B and 4, so the key is EA4.\n\nA row lists the paints that can be the closest to a color with this key, the likeliest first. Compare their hex values with your color. "Match" says how near the book comes to colors like this.\n\n${table(["Key", "Match", "Paints"], rows)}\n`;
}

let made;
const lists = () => (made ??= { "colors.md": colors(), "combinations.md": combinations(), "moods.md": moods(), "nearest.md": nearest() });

function skillOfLists(folder) {
  const references = join(folder, "skills", NAME, "references");
  mkdirSync(references, { recursive: true });
  cpSync(join(HERE, "instructions.md"), join(folder, "skills", NAME, "SKILL.md"));
  cpSync(join(SKILL, "references/the-book.md"), join(references, "the-book.md"));
  for (const [name, content] of Object.entries(lists())) writeFileSync(join(references, name), content);
  cpSync(join(HERE, "readme.md"), join(folder, "README.md"));
  for (const name of ["LICENSE", "PRIVACY.md"]) cpSync(join(PLUGIN, name), join(folder, name));
}

export function claude(folder) {
  skillOfLists(folder);
  mkdirSync(join(folder, ".claude-plugin"));
  cpSync(join(PLUGIN, "assets/icon.png"), join(folder, ".claude-plugin/icon.png"));
  const manifest = JSON.parse(text(join(PLUGIN, ".claude-plugin/plugin.json")));
  writeFileSync(join(folder, ".claude-plugin/plugin.json"), `${JSON.stringify({ ...manifest, icon: "./.claude-plugin/icon.png" }, null, 2)}\n`);
}

export function openai(folder) {
  skillOfLists(folder);
  mkdirSync(join(folder, "assets"));
  cpSync(join(PLUGIN, "assets/icon.png"), join(folder, "assets/icon.png"));
  cpSync(join(PLUGIN, "plugin.json"), join(folder, "plugin.json"));
}

export function clawhub(folder) {
  cpSync(SKILL, join(folder, NAME), { recursive: true, filter: path => !path.endsWith(".DS_Store") });
  const { version, homepage } = JSON.parse(text(join(PLUGIN, "plugin.json")));
  const path = join(folder, NAME, "SKILL.md");
  writeFileSync(path, text(path).replace(/^(description: .+)$/m, `$1\nversion: ${version}\nmetadata:\n  openclaw:\n    requires:\n      bins:\n        - node\n    homepage: ${homepage}`));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = process.argv[2];
  if (!target) throw new Error("Usage: node tools/pack/pack.mjs <folder for the ZIP files>");
  mkdirSync(target, { recursive: true });
  for (const [name, make] of Object.entries({ claude, openai, clawhub })) {
    const folder = mkdtempSync(join(tmpdir(), `wada-${name}-`));
    make(folder);
    const zip = join(target, `${name}.zip`);
    rmSync(zip, { force: true });
    execFileSync("zip", ["-qrX", zip, "."], { cwd: folder });
    rmSync(folder, { recursive: true });
    console.log(zip);
  }
}
