import type { APIRoute } from "astro";
import { address } from "../lib/markdown";
import { file } from "../lib/files";

export const GET: APIRoute = () => file("txt", `User-agent: *\nAllow: /\n\nSitemap: ${address("/sitemap.xml")}\n`);
