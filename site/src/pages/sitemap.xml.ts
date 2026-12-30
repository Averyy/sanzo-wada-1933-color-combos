import type { APIRoute } from "astro";
import { colors, combinations, lists } from "../lib/book";
import { translated } from "../lib/language";
import { address } from "../lib/markdown";
import { file } from "../lib/files";
import { prose } from "../lib/prose";

export const GET: APIRoute = () => {
  const paths = ["/", "/combinations", "/colors", ...Object.keys(prose.en).map(name => `/${name}`), ...lists.map(l => `/combinations/${l.id}`), ...combinations.map(c => `/combinations/${c.id}`), ...colors.map(c => `/colors/${c.id}`)];
  const entries = [...paths, ...paths.map(path => translated(path, "ja"))].map(path => `  <url><loc>${address(path)}</loc></url>`);
  return file("xml", ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, "</urlset>", ""].join("\n"));
};
