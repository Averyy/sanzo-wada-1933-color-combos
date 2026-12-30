import { readFileSync } from "node:fs";
import vercel from "@astrojs/vercel";
import { defineConfig, passthroughImageService } from "astro/config";

const { combinations } = JSON.parse(readFileSync(new URL("../dataset/wada.json", import.meta.url), "utf8"));

export default defineConfig({
  site: process.env.SITE_URL ?? "https://www.wada1933.com",
  output: "static",
  adapter: vercel(),
  trailingSlash: "never",
  compressHTML: true,
  build: { inlineStylesheets: "always" },
  devToolbar: { enabled: false },
  markdown: { syntaxHighlight: false },
  image: { service: passthroughImageService() },
  redirects: Object.fromEntries(combinations.filter(c => c.modern_number).map(c => [`/${c.modern_number}`, `/combinations/${c.id}`])),
  vite: { server: { fs: { allow: [".."] } } },
});
