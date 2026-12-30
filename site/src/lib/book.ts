import dataset from "../../../dataset/wada.json?raw";
import colorTable from "../../../plugin/skills/sanzo-wada-colors/references/colors.csv?raw";
import combinationTable from "../../../plugin/skills/sanzo-wada-colors/references/combinations.csv?raw";
import { BLACK, FAMILIES, LARGE, MONTHS, MOODS, TEXT, WHITE, contrast, deltaE, label, library, portion, readable, strongest } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";

const full = JSON.parse(dataset);
const extra = new Map<string, any>([...full.colors, ...full.combinations].map((entry: any) => [entry.id, entry]));
const book = library(colorTable, combinationTable);

export type Color = (typeof book.colors)[number] & {
  id: string;
  english: string;
  japanese: string;
  reading: string;
  meaning: string;
  family: string;
  hex: string;
  oklch: string;
  note: string | null;
  varies: string | null;
  kana: string;
  modern: string;
  measured: Record<string, { hex: string; chips: number }>;
  lab50: number[];
  place?: string | null;
  share?: number | null;
};

export interface Scan {
  edition: string;
  url: string;
}

export type Pair = { colors: { name: string; hex: string; added: boolean }[]; ratio: number; added: boolean };

export interface Combination {
  id: string;
  type: string;
  number: number | null;
  month: number | null;
  colors: Color[];
  moods: Record<string, number>;
  label: string;
  title: string;
  pairs: Pair[];
  large: Pair[];
  editions: string[];
  scans: Scan[];
}

export interface List {
  id: string;
  kind: "color" | "mood" | "month" | "size";
  name: string;
  title: string;
  summary: string;
  combinations: Combination[];
}

const EDITIONS: Record<string, string> = {
  "a-first": "First edition, 1933-34",
  "a-boxed": "Boxed edition, 1934-35",
  "b-cased": "Monthly series, 1934-35",
  "b-reprint": "Monthly series, reprint",
};

const VARIES: Record<string, string> = {
  olive: "Olive is brown in the boxed edition and green in the first.",
};

export const MONTH_NAMES: string[] = MONTHS;
export const sentence = (words: string[]) => (words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
export const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

export const colors: Color[] = book.colors.map((c: any) => {
  const more = extra.get(c.id);
  return { ...c, note: more.meaning_note ?? null, varies: VARIES[c.id] ?? null, kana: more.kana, modern: more.kanji_modern, measured: more.copies, lab50: more.lab };
});
const colorById = new Map(colors.map(c => [c.id, c]));

export const combinations: Combination[] = book.combinations.map((c: any) => {
  const more = extra.get(c.id);
  return {
    ...c,
    colors: c.colors.map((k: any) => ({ ...colorById.get(k.id), place: k.place, share: k.share })),
    label: label(c),
    title: sentence(c.colors.map((k: any) => k.english)),
    pairs: readable(c),
    large: readable(c, LARGE).filter((p: Pair) => p.ratio < TEXT),
    editions: more.editions,
    scans: Object.entries(more.scans).map(([copy, scan]: [string, any]) => ({ edition: EDITIONS[copy], url: scan.page })),
  };
});

const order = new Map(combinations.map((c, i) => [c.id, i]));
const among = (key: (c: Combination) => number) => (a: Combination, b: Combination) => key(b) - key(a) || order.get(a.id)! - order.get(b.id)!;

const sizes: List[] = [
  { id: "two-color", name: "Two colors", count: "two", type: "two-color" },
  { id: "three-color", name: "Three colors", count: "three", type: "three-color" },
  { id: "four-color", name: "Four colors", count: "four", type: "four-color" },
].map(({ id, name, count, type }) => {
  const found = combinations.filter(c => c.type === type);
  return { id, kind: "size", name, title: `${capital(type)} combinations`, summary: `All ${found.length} combinations of ${count} colors in the book, in its own order.`, combinations: found };
});

const families: List[] = FAMILIES.map((family: string) => {
  const found = combinations.filter(c => portion(c, family) > 0).sort(among(c => portion(c, family)));
  const own = colors.filter(c => c.family === family).length;
  return {
    id: family,
    kind: "color",
    name: capital(family),
    title: `Color combinations with ${family}`,
    summary: `${found.length} combinations with one of the book's ${own} ${family}s. Those with the most ${family} come first.`,
    combinations: found,
  };
});

export const MOST: Record<string, string> = { calm: "calmest", bold: "boldest", light: "lightest", dark: "darkest", warm: "warmest", cool: "coolest", earthy: "most earthy", playful: "most playful" };

const moods: List[] = Object.keys(MOODS).map(mood => {
  const found = combinations.filter(c => strongest(c).includes(mood)).sort(among(c => c.moods[mood]));
  return {
    id: mood,
    kind: "mood",
    name: capital(mood),
    title: `${capital(mood)} color combinations`,
    summary: `The ${found.length} ${MOST[mood]} combinations in the book, computed from the measured colors. The strongest come first.`,
    combinations: found,
  };
});

const months: List[] = MONTHS.map((name: string, i: number) => {
  const found = combinations.filter(c => c.month === i + 1);
  return {
    id: name.toLowerCase(),
    kind: "month",
    name,
    title: `${name} color combinations`,
    summary: `The six color cards Sanzo Wada made for ${name} in the monthly series of 1934-35. The first color is the large field, and the others are narrow bands under it.`,
    combinations: found,
  };
});

export const lists: List[] = [...families, ...moods, ...months, ...sizes];
export const kinds: { kind: List["kind"]; title: string }[] = [
  { kind: "color", title: "By color" },
  { kind: "mood", title: "By mood" },
  { kind: "month", title: "By month" },
  { kind: "size", title: "By number of colors" },
];

export const withColor = (id: string) => combinations.filter(c => c.colors.some(k => k.id === id));
export const partners = (combination: Combination) =>
  combinations
    .filter(c => c.id !== combination.id)
    .map(c => ({ combination: c, shared: c.colors.filter(k => combination.colors.some(own => own.id === k.id)) }))
    .filter(({ shared }) => shared.length > 1);
export const neighbors = (color: Color, count = 4) =>
  colors
    .filter(c => c.id !== color.id)
    .map(c => ({ color: c, distance: deltaE(color.lab, c.lab) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count);
export const twins = (color: Color) => colors.filter(c => c.english === color.english && c.id !== color.id);
export const onWhite = (hex: string) => contrast(hex, WHITE);
export const onBlack = (hex: string) => contrast(hex, BLACK);
export const byNumber = new Map(combinations.filter(c => c.number).map(c => [c.number!, c]));
export const TOTAL = { combinations: combinations.length, colors: colors.length, numbered: byNumber.size };
