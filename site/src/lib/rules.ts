import { BLACK, WHITE } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";

export const RULES = [
  "Keep the combination whole and use its exact values. If you need more colors, take a combination that has more.",
  "Let one color lead and give it a real field, such as the whole page or a full section. On the book's own monthly cards the main color fills 55 to 78 % of the strip.",
  `Check every text: 4.5:1 for normal text, 3:1 for large text and icons. White ${WHITE} and Black ${BLACK} come from the same book and may be added for text.`,
  "Let the colors meet at an edge, without gradients between them. For borders and hover states mix two of its own colors.",
  "Say which combination you used, with its link.",
];

export const FIRST = "An id that ends in -first is that number as the first edition printed it. The boxed edition changed it.";

export const ruleList = (rules: string[]) => rules.map(rule => `- ${rule}`).join("\n");
