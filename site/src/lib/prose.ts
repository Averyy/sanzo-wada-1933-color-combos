import type { MarkdownInstance } from "astro";
import type { Language } from "./language";
import { address } from "./markdown";

interface Front {
  heading: string;
  lead: string;
  intro?: string;
  paperback?: string;
  title: string;
  description: string;
}

const named = <T>(found: Record<string, T>) => Object.fromEntries(Object.entries(found).map(([path, value]) => [path.match(/([^/]+)\.md/)![1], value]));

export const prose: Record<Language, Record<string, MarkdownInstance<Front>>> = {
  en: named(import.meta.glob<MarkdownInstance<Front>>("../text/*.md", { eager: true })),
  ja: named(import.meta.glob<MarkdownInstance<Front>>("../text/ja/*.md", { eager: true })),
};
const raw = named(import.meta.glob<string>("../text/*.md", { query: "?raw", import: "default", eager: true }));

const finish = (html: string) =>
  html.replace(/(<[^>]*>)|([\u3040-\u30ff\u3400-\u9fff]+)|-(?=color\b)/g, (_, tag, japanese) => tag ?? (japanese ? `<span lang="ja">${japanese}</span>` : "-\u2060"));

const parts = (html: string) => html.split(/(?=<h2[ >])/).filter(part => part.trim()).map(part => ({ id: part.match(/^<h2 id="([^"]+)"/)![1], html: part }));

export async function sections(name: string, lang: Language) {
  const english = parts(finish(await prose.en[name].compiledContent()));
  if (lang === "en") return english;
  const own = parts(await prose[lang][name].compiledContent());
  if (own.length !== english.length) throw new Error(`${name}.md has ${english.length} sections in English and ${own.length} in ${lang}`);
  return own.map(({ html }, i) => ({ id: english[i].id, html: html.replace(/^<h2 id="[^"]+"/, `<h2 id="${english[i].id}"`).replace(/(\d)〜(?=\d)/g, "$1〜\u2060") }));
}

const reachable = (path: string) => address(/\.\w+$/.test(path) ? path : `${path}.md`);

export function proseDocument(name: string) {
  const { heading, lead, intro, paperback } = prose.en[name].frontmatter;
  const body = raw[name].replace(/^---\n[\s\S]*?\n---\n/, "").replace(/\]\((\/[^)]*)\)/g, (_, path) => `](${reachable(path)})`);
  return `# ${heading}\n\n> ${lead}\n\n${address(`/${name}`)}\n${intro ? `\n${[intro, paperback].filter(Boolean).join(" ")}\n` : ""}${body}`;
}
