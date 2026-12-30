import names from "../data/names.ja.json";
import { type Color, type Combination, colors } from "./book";

const found = names as Record<string, { kana: string; text: string | null }>;
const wide = (text: string) => text.replace(/\(/g, "（").replace(/\)/g, "）").replaceAll("、", "・");
const byId = new Map(colors.map(c => [c.id, wide(c.modern)]));
const byHex = new Map(colors.map(c => [c.hex, c.id]));

export const kana = (c: { id: string }) => found[c.id].kana;
export const name = (c: { id: string }) => byId.get(c.id)!;
export const english = ({ hex }: { hex: string }) => byId.get(byHex.get(hex)!)!;
export const parts = (text: string) => text.match(/^([^（]+)(（.+）)?$/)!.slice(1) as [string, string | undefined];

export function full(c: { id: string }) {
  const [plain, extra] = parts(name(c));
  return `${plain}（${kana(c)}${extra ? `・${extra.slice(1, -1)}` : ""}）`;
}

export const shortMeaning = (c: { id: string }) => found[c.id].text?.match(/^.*?。/)![0] ?? "";

export function printed(c: Color) {
  const spelled = wide(c.japanese) !== name(c) && `表記は「${wide(c.japanese)}」`;
  const read = c.kana !== kana(c) && `ふりがなは「${c.kana}」`;
  return spelled || read ? `原本の${[spelled, read].filter(Boolean).join("、")}です。` : null;
}

export function label(c: Combination) {
  const number = c.id.match(/\d+/)![0];
  if (c.month) return `${c.month}月の配色 ${number}番`;
  if (c.type === "plate") return `多色配合の例 ${number}`;
  return `${c.colors.length}色配色 ${number}番${c.id.endsWith("-first") ? "（初版）" : ""}`;
}

export const spellings = (c: Color) => {
  const plain = c.reading.normalize("NFD").replace(/\p{M}/gu, "");
  const long = c.reading.replaceAll("ō", "ou").replaceAll("ū", "uu").replaceAll("ī", "ii");
  return [...new Set([name(c), wide(c.japanese), c.kana, kana(c), ...[c.reading, plain, long].flatMap(word => [word, word.replaceAll("-", "")])])].join(" ");
};
