import { BLACK, LARGE, WHITE, contrast, ratio } from "../../../skills/sanzo-wada-colors/scripts/wada.mjs";
import { type Combination, type Pair, capital } from "./book";

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const one = (value: number, single: string, several: string) => (value === 1 ? single : several);

function strongest({ colors }: Combination) {
  const pairs = colors.flatMap((a, i) => colors.slice(i + 1).map(b => ({ a, b, value: contrast(a.hex, b.hex) as number })));
  return pairs.reduce((best, pair) => (pair.value > best.value ? pair : best));
}

export interface Group {
  words: string[];
  pairs: Pair[];
}

export function textContrast(c: Combination): Group[] {
  const own = c.pairs.filter(p => !p.added);
  const added = c.pairs.filter(p => p.added);
  const paints = ([["White", WHITE], ["Black", BLACK]] as [string, string][]).filter(([, hex]) => c.colors.every(k => k.hex !== hex));
  const used = paints.filter(([name]) => added.some(p => p.colors.some(k => k.added && k.name === name))).map(([name, hex]) => `${name} (${hex})`);

  if (own.length) {
    const more = { words: [`${capital(COUNT[added.length] ?? String(added.length))} more ${one(added.length, "pair works", "pairs work")} with the book's ${used.join(" or ")}.`], pairs: added };
    return [{ words: [one(own.length, "This pair meets 4.5:1 for normal text.", "These pairs meet 4.5:1 for normal text.")], pairs: own }, ...(added.length ? [more] : [])];
  }

  const { a, b, value } = strongest(c);
  const large = value >= LARGE;
  const first =
    c.colors.length === 2
      ? `At ${ratio(value)}, the two colors ${large ? "work together for large text and icons only" : "are too close for text or icons on each other"}. Normal text needs 4.5:1.`
      : large
        ? `No two of its colors reach the 4.5:1 that normal text needs. The strongest pair, ${a.english} and ${b.english} at ${ratio(value)}, works for large text and icons only.`
        : "No two of its colors reach the 4.5:1 that normal text needs, or the 3:1 for large text and icons.";
  const second = used.length
    ? `Use the book's ${used.join(" or ")} for normal text.`
    : `The book's ${paints.map(([name, hex]) => `${name} (${hex})`).join(" and ")} ${one(paints.length, "doesn't", "don't")} reach 4.5:1 on them either.`;
  return [{ words: [first, second], pairs: added }];
}
