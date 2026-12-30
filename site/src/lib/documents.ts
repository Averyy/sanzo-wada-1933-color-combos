import { BLACK, MOODS, WHITE, css, cut, ratio, strongest } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";
import { type Color, type Combination, type List, MOST, type Pair, TOTAL, colors, combinations, kinds, lists, neighbors, onBlack, onWhite, partners, sentence, twins, withColor } from "./book";
import { groundsText } from "./grounds";
import { address, document, page, rows } from "./markdown";
import { FIRST, RULES, ruleList } from "./rules";

export const pairText = ({ colors: [a, b], ratio: value }: Pair) => `${a.name} and ${b.name} ${ratio(value)}`;
const moodScale = (c: Combination) => Object.fromEntries(Object.keys(MOODS).map(mood => [mood, Math.round(c.moods[mood] * 100)]));
const swatch = (c: Color) => `${c.english}${twins(c).length ? ` ${c.japanese}` : ""} ${c.hex}${c.share ? ` ${c.share}%` : ""}`;
const otherColor = (c: Color) => twins(c).map(t => `[${t.japanese}](${page(`/colors/${t.id}`)}) ${t.hex}`).join(", ");
const pairData = (p: Pair) => ({ colors: p.colors.map(k => k.hex), names: p.colors.map(k => k.name), ratio: cut(p.ratio), added: p.added });

function readableShort(combination: Combination) {
  const own = combination.pairs.filter(p => !p.added);
  const some = (own.length ? own : combination.pairs).slice(0, 2).map(pairText).join(", ");
  if (!some) return "none";
  return own.length ? some : `with White or Black added: ${some}`;
}

export function origin(c: Combination) {
  if (c.month) return [`${c.label}, from the monthly color cards of Sanzo Wada's Haishoku Sōkan (1934-35).`];
  if (c.type === "plate") return [`${c.label} in the first edition of Sanzo Wada's Haishoku Sōkan (1933-34).`];
  return [
    `${c.label.replace(" of the first edition", "")} in ${c.id.endsWith("-first") ? "the first edition of " : ""}Sanzo Wada's Haishoku Sōkan (1933-35).`,
    c.number ? `No. ${c.number} in A Dictionary of Color Combinations.` : "It is not in A Dictionary of Color Combinations, the modern paperback.",
  ];
}

const tableOf = (some: Combination[]) => [rows(["Combination", "Colors", "For text", "Mood"], some.map(c => [`[${c.id}](${page(`/combinations/${c.id}`)})`, c.colors.map(swatch).join(", "), readableShort(c), strongest(c).join(", ")])), some.some(c => c.id.endsWith("-first")) && FIRST];

export function combinationDocument(c: Combination) {
  const related = partners(c).slice(0, 8);
  const shares = c.colors.some(k => k.share);
  return document(
    `# ${c.title}`,
    `> ${origin(c).join(" ")} Measured from the original paper.`,
    address(`/combinations/${c.id}`),
    rows(
      ["Place", "Color", "Hex", "OKLCH", ...(shares ? ["Share"] : []), "Japanese", "What it says"],
      c.colors.map(k => [k.place ?? "", `[${k.english}](${page(`/colors/${k.id}`)})`, k.hex, k.oklch, ...(shares ? [`${k.share}%`] : []), `${k.japanese} (${k.reading})`, k.meaning]),
    ),
    strongest(c).length > 0 && `It is among the ${sentence(strongest(c).map((mood: string) => MOST[mood]))} fifth of the book.`,
    ...c.colors.filter(k => twins(k).length).map(k => `The book calls two different colors ${k.english}. This one is ${k.japanese} ${k.hex}, the other is ${otherColor(k)}.`),
    "## What is readable on each color",
    ...groundsText(c),
    "## CSS",
    `\`\`\`css\n${css(c)}\n\`\`\``,
    `To see it with a brand color in place, put the six digits of that color for RRGGBB: \`/near/RRGGBB/${c.id}.md\`. For #0E7C66 that is ${address(`/near/0E7C66/${c.id}.md`)}.`,
    "## Use it",
    ruleList(RULES),
    "## The original page",
    c.scans.map(s => `- [${s.edition}](${s.url}), at the National Diet Library`).join("\n"),
    related.length > 0 && "## Others that share two or more of its colors",
    related.length > 0 && related.map(({ combination }) => `- [${combination.id}](${page(`/combinations/${combination.id}`)}): ${combination.colors.map(swatch).join(", ")}`).join("\n"),
  );
}

export function combinationData(c: Combination) {
  return {
    id: c.id,
    label: c.label,
    url: address(`/combinations/${c.id}`),
    modern_number: c.number,
    month: c.month,
    colors: c.colors.map(k => ({ id: k.id, english: k.english, japanese: k.japanese, reading: k.reading, meaning: k.meaning, hex: k.hex, oklch: k.oklch, place: k.place ?? null, share: k.share ?? null })),
    readable: c.pairs.map(pairData),
    large_text_only: c.large.map(pairData),
    moods: moodScale(c),
    original: c.scans,
  };
}

export function colorDocument(c: Color) {
  const found = withColor(c.id);
  return document(
    `# ${c.english} ${c.japanese}`,
    `> ${c.hex}. The Japanese name is ${c.japanese} (${c.reading}), "${c.meaning}". It appears in ${found.length} ${found.length === 1 ? "combination" : "combinations"} in Sanzo Wada's Haishoku Sōkan (1933-35).`,
    address(`/colors/${c.id}`),
    c.note,
    c.varies,
    twins(c).length > 0 && `The book calls two different colors ${c.english}. The other one is ${otherColor(c)}.`,
    rows(["Hex", "OKLCH", "Lab D50", "With White", "With Black"], [[c.hex, c.oklch, c.lab50.join(" "), ratio(onWhite(c.hex)), ratio(onBlack(c.hex))]]),
    `White is ${WHITE} and Black is ${BLACK}, both from the same book.`,
    `## Combinations with ${c.english}`,
    ...tableOf(found),
    "## The closest other colors in the book",
    neighbors(c).map(({ color, distance }) => `- [${color.english}](${page(`/colors/${color.id}`)}) ${color.hex}, ${distance.toFixed(1)} ΔE away`).join("\n"),
  );
}

export function colorData(c: Color) {
  return {
    id: c.id,
    english: c.english,
    japanese: c.japanese,
    kana: c.kana,
    reading: c.reading,
    meaning: c.meaning,
    meaning_note: c.note,
    family: c.family,
    url: address(`/colors/${c.id}`),
    hex: c.hex,
    oklch: c.oklch,
    lab_d50: c.lab50,
    combinations: withColor(c.id).map(k => ({ id: k.id, url: address(`/combinations/${k.id}`), colors: k.colors.map(s => ({ id: s.id, english: s.english, hex: s.hex, share: s.share ?? null })) })),
    closest: neighbors(c).map(({ color, distance }) => ({ id: color.id, hex: color.hex, delta_e: Number(distance.toFixed(1)) })),
  };
}

export const listDocument = (list: List) =>
  document(
    `# ${list.title}, by Sanzo Wada`,
    `> ${list.summary} From Haishoku Sōkan (1933-35), measured from the original paper.`,
    address(`/combinations/${list.id}`),
    "Read the whole list and picture each combination filling the screen. Take the one that fits what the design says, not simply the first. Its own page has the CSS and every readable pair. The last column names each mood in which it is among the strongest fifth of the book.",
    ...tableOf(list.combinations),
  );

const BRAND = `For a brand color, open \`/near/RRGGBB.md\` with its six digits for RRGGBB. For #0E7C66 that is ${address("/near/0E7C66.md")}.`;

const listLinks = (kind: List["kind"]) =>
  lists
    .filter(l => l.kind === kind)
    .map(l => `- [${l.name}](${page(`/combinations/${l.id}`)}): ${l.combinations.length} combinations`)
    .join("\n");

export const combinationsDocument = () =>
  document(
    `# ${TOTAL.combinations} color combinations by Sanzo Wada`,
    "> Every combination in Haishoku Sōkan (1933-35), the book behind A Dictionary of Color Combinations, measured from the original paper. Open the list that fits the job.",
    address("/combinations"),
    `${BRAND} For a number from A Dictionary of Color Combinations, put it in the address: ${address("/135.md")} is no. 135.`,
    ...kinds.flatMap(({ kind, title }) => [`## ${title}`, listLinks(kind)]),
    "## Composition plates",
    combinations
      .filter(c => c.id.startsWith("plate"))
      .map(c => `- [${c.label}](${page(`/combinations/${c.id}`)}): ${c.colors.length} colors on one page`)
      .join("\n"),
    "## All of them in one file",
    `- [combinations.csv](${address("/data/combinations.csv")}): one row per combination`,
  );

export const colorsDocument = () =>
  document(
    "# Colors by Sanzo Wada",
    `> The ${TOTAL.colors} named colors of Haishoku Sōkan (1933-35), measured from the original paper, each with its Japanese name and what that name says.`,
    address("/colors"),
    `${BRAND} To compare by eye, use the OKLCH values: first the hue (the third number), then the lightness (the first), then the chroma (the second).`,
    ...lists
      .filter(l => l.kind === "color")
      .flatMap(l => {
        const own = colors.filter(c => c.family === l.id);
        return [
          `## ${l.name}`,
          rows(
            ["Color", "Hex", "OKLCH", "Japanese", "What it says", "Combinations"],
            own.map(c => [`[${c.english}](${page(`/colors/${c.id}`)})`, c.hex, c.oklch, c.japanese, c.meaning, String(withColor(c.id).length)]),
          ),
        ];
      }),
  );

export const guide = () =>
  document(
    "# Wada 1933",
    `> ${TOTAL.combinations} color combinations and ${TOTAL.colors} named colors from Sanzo Wada's Haishoku Sōkan (1933-35), the book behind A Dictionary of Color Combinations. All were measured from the original paper. Use them whenever a design needs colors.`,
    `Base URL: ${address("/")}`,
    "Every combination is a finished decision by a painter. Take one of them whole instead of inventing a palette.",
    "### Pick one",
    [
      "1. See what is already fixed: a brand color, a mood, a month, the number of colors.",
      "2. Open the list that fits, below. Read all of it and picture each combination filling the screen. Take the one that fits what the design says, not simply the first.",
      "3. Open that combination for its exact values, its CSS and the pairs that are readable as text.",
    ].join("\n"),
    `**With a brand color,** open \`/near/RRGGBB.md\` with its six digits for RRGGBB. For #0E7C66 that is ${address("/near/0E7C66.md")}. The answer has every combination that goes with it and names the calmest, boldest, lightest and so on. The brand color stays exactly as it is and takes the place of the closest paint, so open the combination from that page: its CSS and contrasts then have the brand color in place. A brand color wins over a mood. If you can only open pages that are linked, ask for the text of that address to be pasted into the chat. The closest color in [all colors](${page("/colors")}) shows what goes with it too, but the contrasts there are those of the paint, not of the brand color.`,
    `**With a number** from A Dictionary of Color Combinations, open that number: ${address("/135.md")} is no. 135. They run from 1 to 348.`,
    "### Use it",
    ruleList(RULES),
    "### If you can run commands",
    "This installs a skill that does all of this offline:",
    "```sh\nnpx skills add www.wada1933.com\n```",
    "### Formats",
    "Every page exists as Markdown and every color and combination also as JSON. Put `.md` or `.json` after its address.",
    ...kinds.flatMap(({ kind, title }) => [`## Combinations ${title.toLowerCase()}`, listLinks(kind)]),
    "## Everything in one file",
    [
      `- [combinations.csv](${address("/data/combinations.csv")}): all ${TOTAL.combinations} combinations, one per row, with color ids, hex values and the best contrast`,
      `- [colors.csv](${address("/data/colors.csv")}): all ${TOTAL.colors} colors with hex, OKLCH and both names`,
      `- [wada.json](${address("/data/wada.json")}): the full dataset with every copy and scan (about 760 KB)`,
    ].join("\n"),
    "## About",
    [
      `- [About the book](${page("/about")}): what Haishoku Sōkan is, its editions, its author and its original pages`,
      `- [How the colors were measured](${page("/method")}): the scans, the color charts and how far to trust a value`,
      `- [For your agent](${page("/agents")}): how to give this to Claude Code, Codex, Cursor, Claude and other chats`,
    ].join("\n"),
  );

export const describeCombination = (c: Combination) => `${sentence(c.colors.map(k => `${k.english} ${k.hex}`))}. ${origin(c).join(" ")}`;
