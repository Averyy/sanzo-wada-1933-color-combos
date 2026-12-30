import { BLACK, WHITE, grounds, ratio } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";
import { rows } from "./markdown";

const list = (some: any[]) => some.map(k => `${k.name} ${ratio(k.ratio)}`).join(", ") || "none";

export function groundsText(combination: any) {
  const all: any[] = grounds(combination);
  return [
    `Normal text needs a contrast of 4.5:1, large text and icons 3:1. White ${WHITE} and Black ${BLACK} come from the same book and may be added to any combination.`,
    rows(["On this color", "Normal text", "Only large text and icons"], all.map(({ color, text, large }) => [color.brand ? `your ${color.brand}` : `${color.english} ${color.hex}`, list(text), list(large)])),
    !all.some(g => g.text.length) && "Normal text is readable on none of these colors. Use them for large shapes, and set text beside them.",
  ];
}
