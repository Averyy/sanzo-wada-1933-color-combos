import type { MarkdownInstance } from "astro";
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

export const prose = named(import.meta.glob<MarkdownInstance<Front>>("../text/*.md", { eager: true }));
const raw = named(import.meta.glob<string>("../text/*.md", { query: "?raw", import: "default", eager: true }));

const finish = (html: string) =>
  html.replace(/(<[^>]*>)|([\u3040-\u30ff\u3400-\u9fff]+)|-(?=color\b)/g, (_, tag, japanese) => tag ?? (japanese ? `<span lang="ja">${japanese}</span>` : "-\u2060"));

export async function sections(name: string) {
  const html = finish(await prose[name].compiledContent());
  return html.split(/(?=<h2[ >])/).filter(part => part.trim()).map(part => ({ id: part.match(/^<h2 id="([^"]+)"/)![1], html: part }));
}

const reachable = (path: string) => address(/\.\w+$/.test(path) ? path : `${path}.md`);

export function proseDocument(name: string) {
  const { heading, lead, intro, paperback } = prose[name].frontmatter;
  const body = raw[name].replace(/^---\n[\s\S]*?\n---\n/, "").replace(/\]\((\/[^)]*)\)/g, (_, path) => `](${reachable(path)})`);
  return `# ${heading}\n\n> ${lead}\n\n${address(`/${name}`)}\n${intro ? `\n${[intro, paperback].filter(Boolean).join(" ")}\n` : ""}${body}`;
}
