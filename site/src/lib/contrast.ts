import { BLACK, LARGE, WHITE, contrast } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";
import type { Combination, Pair } from "./book";
import type { Words } from "./language";

function strongest({ colors }: Combination) {
  const pairs = colors.flatMap((a, i) => colors.slice(i + 1).map(b => ({ a, b, value: contrast(a.hex, b.hex) as number })));
  return pairs.reduce((best, pair) => (pair.value > best.value ? pair : best));
}

export interface Group {
  words: string[];
  pairs: Pair[];
}

export function textContrast(c: Combination, say: Words["contrast"]): Group[] {
  const own = c.pairs.filter(p => !p.added);
  const added = c.pairs.filter(p => p.added);
  const paints = [{ name: "White", hex: WHITE as string }, { name: "Black", hex: BLACK as string }].filter(({ hex }) => c.colors.every(k => k.hex !== hex));
  const used = paints.filter(({ name }) => added.some(p => p.colors.some(k => k.added && k.name === name)));

  if (own.length) return [{ words: [say.own(own.length)], pairs: own }, ...(added.length ? [{ words: [say.more(added.length, used)], pairs: added }] : [])];

  const { a, b, value } = strongest(c);
  const large = value >= LARGE;
  const first = c.colors.length === 2 ? say.two(value, large) : large ? say.strongest(a, b, value) : say.none;
  return [{ words: [first, used.length ? say.use(used) : say.neither(paints)], pairs: added }];
}
