import { en } from "../words/en";
import { ja } from "../words/ja";

export type Language = "en" | "ja";
export type Words = typeof en;

const all: Record<Language, Words> = { en, ja };

export const LANGUAGES = [{ params: { lang: undefined } }, { params: { lang: "ja" } }];
export const inBoth = <T extends { params: Record<string, string> }>(paths: T[]) => LANGUAGES.flatMap(({ params }) => paths.map(path => ({ ...path, params: { ...path.params, ...params } })));

export const translated = (path: string, lang: Language) => (lang === "ja" ? (path === "/" ? "/ja" : `/ja${path}`) : path);
export const original = (path: string) => path.replace(/^\/ja(?=\/|$)/, "") || "/";

export function language({ pathname }: URL) {
  const lang: Language = /^\/ja(\/|$)/.test(pathname) ? "ja" : "en";
  return { lang, w: all[lang], to: (path: string) => translated(path, lang) };
}
