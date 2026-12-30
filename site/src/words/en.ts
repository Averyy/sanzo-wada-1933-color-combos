import { type Color, type Combination, type List, MONTH_NAMES, TOTAL, capital, kinds, onBlack, onWhite, sentence } from "../lib/book";
import { describeCombination, origin } from "../lib/documents";
import { typeset } from "../lib/typeset";
import { BLACK, WHITE, ratio } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const one = (value: number, single: string, several: string) => (value === 1 ? single : several);
const paint = ({ name, hex }: { name: string; hex: string }) => `${name} (${hex})`;
const titles = Object.fromEntries(kinds.map(({ kind, title }) => [kind, title])) as Record<List["kind"], string>;
const combinationCount = (count: number) => `${count} ${one(count, "combination", "combinations")}`;

export const en = {
  locale: "en_US",
  skip: "Skip to the content",
  share: "Sanzo Wada’s 436 color combinations. A robot gripper holds a strip of three colors and wears the same three.",
  copy: "Copy",
  copyThis: (name: string) => `Copy ${name}`,
  copyColors: (label: string) => `Copy the colors of ${label}`,

  header: { mark: "配色總鑑, Wada 1933, home", main: "Main", home: "Home", combinations: "Combinations", colors: "Colors", about: "About", agents: "For AI agents", language: "Language" },
  footer: { more: "More", method: "How the colors were measured" },

  color: (c: Pick<Color, "id" | "english">) => c.english,
  label: (c: Combination) => c.label,
  names: (c: Combination) => c.colors.map(k => k.english).join(", "),
  family: (id: string) => capital(id),
  mood: (id: string) => id,
  search: (c: Color) => `${c.japanese} ${c.reading}`,
  list: (list: List) => ({ name: list.name, title: list.title, summary: list.summary, count: String(list.combinations.length) }),
  kinds: titles,
  editions: [
    { alt: "The first of the six albums: indigo cloth with the title in gold brush writing, and two labels of the library", title: "First edition, 1933-34", text: "Six albums" },
    { alt: "The first of the twelve boxes: ochre paper with a white drawing of flowers and fruit", title: "Boxed edition, 1934-35", text: "Twelve boxes of loose cards" },
    { alt: "A card for January: a long lavender strip on an eyelet, with narrow bands of yellow, rose, gray, violet and maple", title: "Monthly series, 1934-35", text: "Six cards for every month" },
  ],

  home: {
    title: "Sanzo Wada's color combinations, measured from the 1933-35 original",
    description: `All ${TOTAL.combinations} color combinations from Haishoku Sōkan, the book behind A Dictionary of Color Combinations. Hex values from the original paper, for you and your AI agent.`,
    lead: "Measured from the original 1933-35 paper",
    paste: ["Nothing to install: paste ", " into any chat."],
    shop: "Three combinations at work",
    counter: "Three tea tins on a wooden counter, each printed only in the colors of the combination below it",
    teas: [["Sencha", "Tea"], ["Hojicha", "Tea"], ["Genmaicha", "Tea"]],
    behind: "The book behind A Dictionary of Color Combinations",
    about: "About the book",
    request: "Read https://www.wada1933.com/llms.txt and pick the colors for my design from it.",
    requestName: "the request",
  },

  about: {
    trail: "About",
    lead: ["The book behind", "A Dictionary of Color Combinations."],
    number: ["Replace 135 with your number in ", ""],
    pages: "See the original pages",
    pagesShort: "Original pages",
    method: "How we measured them",
    spread: "The first edition lying open at four-color combinations 59 to 62, with chips of painted paper in printed frames on yellowed pages",
  },

  combinations: {
    trail: "Combinations",
    title: `All ${TOTAL.combinations} color combinations by Sanzo Wada, with hex values`,
    description: "Every combination from Haishoku Sōkan (1933-35), the book behind A Dictionary of Color Combinations. Find one by color, mood, month or number, with hex values measured from the original paper.",
    heading: `${TOTAL.combinations} color combinations by Sanzo Wada`,
    filter: "Filter",
    yours: "Your color",
    placeholder: "Name or hex value",
    choose: "Select a color:",
    all: "All",
    shapes: "Number of colors",
    shape: { "two-color": "Two colors", "three-color": "Three colors", "four-color": "Four colors", card: "Months" } as Record<string, string>,
    text: "For text",
    each: (count: number) => `${count} each`,
    found: "The combinations",
    reset: `Show all ${TOTAL.combinations}`,
    more: "More ways into the book",
    listTitle: (list: List) => `${list.title} by Sanzo Wada, with hex values`,
    listDescription: (list: List) => `${list.summary} From Haishoku Sōkan (1933-35), the book behind A Dictionary of Color Combinations.`,
  },

  combination: {
    title: (c: Combination) => (c.month ? `${MONTH_NAMES[c.month - 1]} colors by Sanzo Wada: ${c.label.split(",")[0].toLowerCase()} of the monthly series` : `${c.title} | Sanzo Wada ${c.number ? `no. ${c.number}` : c.label.toLowerCase()}`),
    description: describeCombination,
    source: (c: Combination) => (c.month ? ["Sanzo Wada's Haishoku Sōkan, monthly series (1934-35)."] : c.type === "plate" ? ["Sanzo Wada's Haishoku Sōkan, first edition (1933-34)."] : origin(c)),
    copyHex: ["Copy hex", "Copy hex values"],
    copyCss: ["Copy CSS", "Copy CSS"],
    colors: "The colors",
    share: ["", " of the strip"],
    alt: (c: Combination) => `${c.label} in the original book: ${c.colors.map(k => k.english).join(", ")}`,
    original: "The original page at the National Diet Library",
    edition: (name: string) => name,
    contrast: "Text contrast",
    on: (text: string, ground: string) => `${text} on ${ground}`,
    related: "Others that share two or more of its colors",
  },

  contrast: {
    paint: ({ name }: { name: string; hex: string }) => name,
    own: (count: number) => one(count, "This pair meets 4.5:1 for normal text.", "These pairs meet 4.5:1 for normal text."),
    more: (count: number, used: { name: string; hex: string }[]) => `${capital(COUNT[count] ?? String(count))} more ${one(count, "pair works", "pairs work")} with the book's ${used.map(paint).join(" or ")}.`,
    two: (value: number, large: boolean) => `At ${ratio(value)}, the two colors ${large ? "work together for large text and icons only" : "are too close for text or icons on each other"}. Normal text needs 4.5:1.`,
    strongest: (a: Color, b: Color, value: number) => `No two of its colors reach the 4.5:1 that normal text needs. The strongest pair, ${a.english} and ${b.english} at ${ratio(value)}, works for large text and icons only.`,
    none: "No two of its colors reach the 4.5:1 that normal text needs, or the 3:1 for large text and icons.",
    use: (used: { name: string; hex: string }[]) => `Use the book's ${used.map(paint).join(" or ")} for normal text.`,
    neither: (paints: { name: string; hex: string }[]) => `The book's ${paints.map(paint).join(" and ")} ${one(paints.length, "doesn't", "don't")} reach 4.5:1 on them either.`,
  },

  colors: {
    trail: "Colors",
    title: "Sanzo Wada's colors, with hex values and Japanese names",
    description: `The ${TOTAL.colors} named colors of Haishoku Sōkan (1933-35), the book behind A Dictionary of Color Combinations, with hex values measured from the original paper and what each Japanese name says.`,
    set: "The colors of Haishoku Sōkan",
    heading: "Colors",
    jump: "Go to a color",
  },

  colorPage: {
    title: (c: Color) => `${c.english} ${c.japanese} ${c.hex}: a color by Sanzo Wada`,
    description: (c: Color, count: number) => `${c.english} is ${c.hex}. Its Japanese name ${c.japanese} (${c.reading}) says "${c.meaning}". See the ${combinationCount(count)} Sanzo Wada made with it.`,
    lines: (c: Color) => [c.varies, c.meaning.toLowerCase() !== c.english.toLowerCase() && `The Japanese name means ${c.meaning}.`, c.note].filter(Boolean).join(" "),
    twin: (c: Color) => [`The book calls two different colors ${typeset(c.english)}. The other one is `, "."],
    values: (c: Color) => [
      { name: "Hex", detail: "", value: c.hex, copy: true },
      { name: "OKLCH", detail: "", value: c.oklch },
      { name: "Lab D50", detail: "", value: c.lab50.join(" ") },
      { name: "With White", detail: WHITE as string, value: ratio(onWhite(c.hex)) },
      { name: "With Black", detail: BLACK as string, value: ratio(onBlack(c.hex)) },
    ] as { name: string; detail: string; value: string; copy?: boolean }[],
    used: (c: Color, count: number) => `${combinationCount(count)} with ${c.english}`,
    closest: (c: Color) => `Closest colors to ${c.english}`,
    closer: "A smaller ΔE means a closer match.",
  },
};
