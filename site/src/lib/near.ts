import colorTable from "../../../plugin/skills/sanzo-wada-colors/references/colors.csv?raw";
import combinationTable from "../../../plugin/skills/sanzo-wada-colors/references/combinations.csv?raw";
import { BLACK, FAR, LARGE, MOODS, TEXT, WHITE, closeness, contrast, css, cut, label, library, pick, place, ratio, readHex, readable, toOklch } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";
import { groundsText } from "./grounds";
import { address, document, page, rows } from "./markdown";
import { FIRST, RULES, ruleList } from "./rules";

const book = library(colorTable, combinationTable);
const byId = new Map<string, any>(book.combinations.map((c: any) => [c.id, c]));

const MOST: Record<string, string> = { calm: "The calmest", bold: "The boldest", light: "The lightest", dark: "The darkest", warm: "The warmest", cool: "The coolest", earthy: "The most earthy", playful: "The most playful" };

const sentence = (words: string[]) => (words.length < 2 ? words[0] : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const placedPath = (hex: string, id: string) => `/near/${hex.slice(1)}/${id}`;
const share = (color: any) => (color.share ? ` ${color.share}%` : "");
const standing = (c: any, mood: string) => Math.round(c.moods[mood] * 100);
const standings = (c: any) => Object.fromEntries(Object.keys(MOODS).map(mood => [mood, standing(c, mood)]));
const partners = (c: any) => c.colors.filter((k: any) => !k.brand);
const pairText = (pair: any) => `${pair.colors[0].name} and ${pair.colors[1].name} ${ratio(pair.ratio)}`;
const pairData = (pair: any) => ({ colors: pair.colors.map((k: any) => k.hex), ratio: cut(pair.ratio), added: pair.added });
const colorData = (hex: string) => (k: any) => ({ id: k.id, english: k.english, hex: k.hex, use: k.brand ?? k.hex, place: k.place, share: k.share, contrast_with_yours: k.brand ? null : cut(contrast(hex, k.hex)) });

function split(c: any) {
  const pairs = readable(c, LARGE);
  return { text: pairs.filter((p: any) => p.ratio >= TEXT), large: pairs.filter((p: any) => p.ratio < TEXT) };
}

function found(hex: string) {
  const { results, closest } = pick(book, { near: hex, limit: book.combinations.length });
  const mostly = Object.keys(MOODS).map(mood => ({ mood, best: [...results].sort((a: any, b: any) => b.moods[mood] - a.moods[mood]).slice(0, 3) }));
  return { results, closest, mostly };
}

export function hexFrom(text = ""): string | null {
  try {
    return readHex(decodeURIComponent(text));
  } catch {
    return null;
  }
}

export const isCombination = (id = "") => byId.has(id);

export function nearDocument(hex: string) {
  const { results, closest, mostly } = found(hex);
  const [first] = closest;
  return document(
    `# What goes with ${hex}`,
    `> ${results.length} combinations from Sanzo Wada's Haishoku Sōkan (1933-35) that hold one of the paints nearest to ${hex}. The closest is ${first.color.english} ${first.color.hex}: ${closeness(first.distance)} (${first.distance.toFixed(1)} ΔE).`,
    address(`/near/${hex.slice(1)}.md`),
    `Keep ${hex} exactly as it is. It takes the place of the paint named in the second column, and the other colors come from the book. Each link opens the combination with ${hex} already in place: its CSS, every contrast and how to use it.`,
    first.distance >= FAR && `The book has no paint really near ${hex}, so say that when you suggest one of these. They show what goes with its family. With ${hex} in place the balance shifts, so look at the finished design before you settle.`,
    `Normal text needs a contrast of 4.5:1, large text and icons 3:1. ${hex} reaches ${ratio(contrast(hex, WHITE))} with White ${WHITE} and ${ratio(contrast(hex, BLACK))} with Black ${BLACK}. Both come from the same book and may be added to any combination.`,
    "## Combinations",
    "The closest paint comes first. Picture each one filling the screen and take the one that fits what the design says.",
    rows(
      ["Combination", `${hex} replaces`, `The other colors, each with its contrast to ${hex}`, `Readable without ${hex}`],
      results.map((c: any) => [
        `[${c.id}](${page(placedPath(hex, c.id))})`,
        `${c.stand.english} ${c.stand.hex}${share(c.colors.find((k: any) => k.brand))}`,
        partners(c).map((k: any) => `${k.english} ${k.hex}${share(k)} (${ratio(contrast(hex, k.hex))})`).join(", "),
        split(c).text.filter((p: any) => !p.yours).slice(0, 2).map(pairText).join(", ") || "none",
      ]),
    ),
    results.some((c: any) => c.id.endsWith("-first")) && FIRST,
    "## If a mood is wanted too",
    "The number compares a combination with the whole book: 100 is the most, and 80 or more is the strongest fifth.",
    mostly.map(({ mood, best }) => `- ${MOST[mood]}: ${best.map((c: any) => `[${c.id}](${page(placedPath(hex, c.id))}) ${standing(c, mood)}`).join(", ")}`).join("\n"),
    "## The closest paints",
    closest.map(({ color, distance }: any) => `- [${color.english}](${page(`/colors/${color.id}`)}) ${color.japanese} ${color.hex}, ${closeness(distance)} (${distance.toFixed(1)} ΔE)`).join("\n"),
  );
}

export function nearData(hex: string) {
  const { results, closest, mostly } = found(hex);
  return {
    color: hex,
    url: address(`/near/${hex.slice(1)}.json`),
    contrast: { white: cut(contrast(hex, WHITE)), black: cut(contrast(hex, BLACK)) },
    closest: closest.map(({ color, distance }: any) => ({ id: color.id, english: color.english, hex: color.hex, delta_e: Number(distance.toFixed(1)) })),
    total: results.length,
    strongest_by_mood: Object.fromEntries(mostly.map(({ mood, best }) => [mood, best.map((c: any) => c.id)])),
    combinations: results.map((c: any) => placedData(hex, c.id)),
  };
}

export function placedDocument(hex: string, id: string) {
  const c = place(byId.get(id), hex);
  const own = c.colors.find((k: any) => k.brand);
  const weak = partners(c).filter((k: any) => contrast(hex, k.hex) < LARGE);
  const shares = Boolean(own.share);
  const [l, chroma, hue] = toOklch(hex);
  return document(
    `# ${label(c)}${c.month ? "," : ""} with ${hex}`,
    `> ${hex} takes the place of ${c.stand.english} ${c.stand.hex} in this combination from Sanzo Wada's Haishoku Sōkan (1933-35). The two are ${c.distance.toFixed(1)} ΔE apart: ${closeness(c.distance)}.`,
    address(`${placedPath(hex, id)}.md`),
    rows(
      ["Place", "Color", "Hex", "OKLCH", ...(shares ? ["Share"] : []), `Contrast with ${hex}`],
      c.colors.map((k: any) => [
        k.place ?? "",
        k.brand ? "your color" : `[${k.english}](${page(`/colors/${k.id}`)})`,
        k.brand ?? k.hex,
        k.brand ? `${l.toFixed(4)} ${chroma.toFixed(4)} ${hue.toFixed(1)}` : k.oklch,
        ...(shares ? [`${k.share}%`] : []),
        k.brand ? "" : ratio(contrast(hex, k.hex)),
      ]),
    ),
    `On the mood scale of the book, from 0 to 100: ${Object.entries(standings(c)).map(([mood, value]) => `${mood} ${value}`).join(", ")}.`,
    "## What is readable on each color",
    ...groundsText(c),
    weak.length > 0 && `Beside ${sentence(weak.map((k: any) => k.english))}, ${hex} reaches less than 3:1. Use the two together only as decoration, never for text, an icon or the edge of a button.`,
    "## CSS",
    `\`\`\`css\n${css(c)}\n\`\`\``,
    "## Use it",
    ruleList([
      `Keep ${hex} exactly as it is.${shares ? ` In the book its place takes ${own.share}% of the strip. If it has to lead the page, take a combination in which it replaces the large field.` : " It may lead or be the small one: the book gives no shares for this combination."}`,
      ...RULES,
    ]),
    "## As the book prints it",
    `- [${label(c)}](${page(`/combinations/${id}`)}): all of its own colors, and the original page`,
  );
}

export function placedData(hex: string, id: string) {
  const c = place(byId.get(id), hex);
  const { text, large } = split(c);
  return {
    id,
    label: label(c),
    url: address(`/combinations/${id}`),
    with_your_color: address(`${placedPath(hex, id)}.json`),
    replaces: c.stand.id,
    delta_e: Number(c.distance.toFixed(1)),
    colors: c.colors.map(colorData(hex)),
    readable: text.map(pairData),
    large_text_only: large.map(pairData),
    moods: standings(c),
  };
}

export const notHex = () =>
  document(
    "# That isn't a hex value",
    `Put the six digits of a color into the address, as in ${address("/near/0E7C66.md")}.`,
    `All colors of the book are in ${page("/colors")}.`,
  );

export const notCombination = (hex: string) =>
  document(
    "# There is no such combination",
    `The addresses look like ${page(placedPath(hex, "four-color-2"))}. Everything that goes with ${hex} is in ${address(`/near/${hex.slice(1)}.md`)}.`,
  );
