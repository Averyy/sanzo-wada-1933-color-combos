import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { contrast } from "../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";

const OUTPUT = fileURLToPath(new URL("../.vercel/output", import.meta.url));
const OUT = join(OUTPUT, "static");
const LIVE = join(OUTPUT, "functions/_render.func");
const SKILL = fileURLToPath(new URL("../../plugin/skills/sanzo-wada-colors", import.meta.url));
const read = path => readFileSync(join(OUT, path), "utf8");
const isFile = path => existsSync(path) && statSync(path).isFile();
const files = readdirSync(OUT, { recursive: true }).filter(path => isFile(join(OUT, path)));
const pages = files.filter(path => path.endsWith(".html"));
const site = new URL(read("sitemap.xml").match(/<loc>(.+?)<\/loc>/)[1]).origin;
const { routes } = JSON.parse(readFileSync(join(OUTPUT, "config.json"), "utf8"));

const CATCH_ALL = "/ja/nothing-here/at-all";
const routeFor = path => routes.find(route => route.src && route.dest !== "/404.html" && !(route.dest === "_render" && new RegExp(route.src).test(CATCH_ALL)) && !route.continue && !route.has && new RegExp(route.src).test(path));
const served = link => {
  const path = decodeURIComponent(link.replace(/[?#].*$/, ""));
  const plain = path.replace(/^\/|\/$/g, "");
  return isFile(join(OUT, plain)) || isFile(join(OUT, plain, "index.html")) || Boolean(routeFor(path));
};

async function ask(path) {
  const { handler } = JSON.parse(readFileSync(join(LIVE, ".vc-config.json"), "utf8"));
  const { default: live } = await import(pathToFileURL(join(LIVE, handler)).href);
  return live.fetch(new Request(`${site}${path}`));
}

test("every link to our own site leads somewhere", () => {
  const broken = new Set();
  for (const path of files.filter(name => /\.(html|md|txt|json|xml)$/.test(name) && !name.startsWith("data/"))) {
    const text = read(path);
    const links = [...text.matchAll(/(?:href|src)="(\/[^"]*)"/g), ...text.matchAll(new RegExp(`${site}(/[^\\s"'<>)\\\\]*)`, "g"))].map(match => match[1].replace(/[.,:]$/, ""));
    for (const link of links) if (!served(link)) broken.add(`${link} in ${path}`);
  }
  assert.deepEqual([...broken].slice(0, 10), []);
});

test("every number of the paperback opens its combination", () => {
  for (let number = 1; number <= 348; number++) {
    assert.match(read(`${number}.md`), new RegExp(`No\\. ${number} in A Dictionary of Color Combinations`));
    const { status, headers } = routeFor(`/${number}`);
    assert.equal(status, 301);
    assert.equal(JSON.parse(read(`${headers.Location}.json`)).modern_number, number);
  }
});

test("every page has its own title, description and address", () => {
  const listed = pages.filter(path => path !== "404.html");
  for (const pattern of [/<title>(.+?)<\/title>/, /<meta name="description" content="(.+?)"/, /<link rel="canonical" href="(.+?)"/]) {
    const found = listed.map(path => read(path).match(pattern)?.[1]);
    assert.ok(found.every(Boolean), `${pattern} is missing on a page`);
    assert.equal(new Set(found).size, found.length, `${pattern} is used twice`);
  }
  assert.equal(read("sitemap.xml").match(/<loc>/g).length, listed.length);
});

test("pictures that browsers keep for a year change their name with their content", () => {
  const pictures = files.filter(path => path.startsWith("paper/"));
  const { combinations } = JSON.parse(read("data/wada.json"));
  assert.equal(pictures.length, 2 * (combinations.length + combinations.filter(c => c.month).length));
  for (const path of pictures) {
    const [, hash] = path.match(/-([0-9a-f]{8})\.webp$/);
    assert.equal(createHash("sha256").update(readFileSync(join(OUT, path))).digest("hex").slice(0, 8), hash, path);
  }
  const { headers } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const rule = headers.find(({ source }) => new RegExp(`^${source}$`).test(`/${pictures[0]}`));
  assert.deepEqual(rule.headers, [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }]);
});

test("a brand color gets its combinations, with true contrasts", async () => {
  const answer = await (await ask("/near/%23c8452d.json")).json();
  assert.equal(answer.closest[0].id, "red-orange");
  assert.ok(answer.combinations.length > 0);
  for (const { id, colors, readable, large_text_only } of answer.combinations) {
    assert.equal(colors.filter(c => c.use === "#C8452D").length, 1, id);
    for (const pair of readable) assert.ok(contrast(...pair.colors) >= 4.5, id);
    for (const pair of large_text_only) assert.ok(contrast(...pair.colors) >= 3 && contrast(...pair.colors) < 4.5, id);
  }
  const [, link] = (await (await ask("/near/C8452D.md")).text()).match(/\]\(https?:\/\/[^/]+(\/near\/C8452D\/[^)]+)\)/);
  const [css] = (await (await ask(link)).text()).match(/:root \{[^}]+\}/);
  assert.match(css, /--brand: #C8452D;/);
  assert.doesNotMatch(css, /#CC3931/);
  assert.equal((await ask("/near/teal.md")).status, 404);
});

test("the skill arrives complete and works", () => {
  const { skills } = JSON.parse(read(".well-known/agent-skills/index.json"));
  const [skill] = skills;
  const archive = readFileSync(join(OUT, skill.url));
  assert.equal(skill.digest, `sha256:${createHash("sha256").update(archive).digest("hex")}`);
  const folder = mkdtempSync(join(tmpdir(), "wada-"));
  writeFileSync(join(folder, "skill.tar.gz"), archive);
  execFileSync("tar", ["-xzf", "skill.tar.gz"], { cwd: folder });
  execFileSync("unzip", ["-q", join(OUT, "sanzo-wada-colors.zip")], { cwd: folder });
  for (const path of readdirSync(SKILL, { recursive: true }).filter(name => isFile(join(SKILL, name)) && !name.endsWith(".DS_Store"))) {
    const original = readFileSync(join(SKILL, path));
    assert.deepEqual(readFileSync(join(folder, path)), original, path);
    assert.deepEqual(readFileSync(join(folder, skill.name, path)), original, path);
  }
  assert.match(execFileSync("node", ["scripts/pick.mjs", "--show", "242"], { cwd: folder, encoding: "utf8" }), /Eosine Pink .+#F3797F/);
});

test("every page exists in both languages, and each names the other", () => {
  const alternates = path => Object.fromEntries([...read(path).matchAll(/<link rel="alternate" hreflang="(.+?)" href="(.+?)"/g)].map(([, lang, href]) => [lang, href]));
  const english = pages.filter(path => path !== "404.html" && !path.startsWith("ja/"));
  assert.equal(pages.filter(path => path.startsWith("ja/")).length, english.length);
  for (const path of english) {
    const plain = `/${path.replace(/\/?index\.html$/, "")}`;
    const [en, ja] = [`${site}${plain}`, `${site}/ja${plain === "/" ? "" : plain}`];
    for (const [file, lang, own, other] of [[path, "en", en, ja], [join("ja", path), "ja", ja, en]]) {
      assert.deepEqual(alternates(file), { en, ja, "x-default": en }, file);
      const page = read(file);
      assert.ok(page.includes(`<html lang="${lang}"`), file);
      assert.ok(page.includes(`<link rel="canonical" href="${own}"`), file);
      assert.ok(page.includes(`href="${new URL(other).pathname}" hreflang="${lang === "en" ? "ja" : "en"}"`), file);
    }
  }
});

test("links on Japanese pages stay in Japanese, and an unknown address there is a real 404", async () => {
  const leaving = new Set();
  for (const path of pages.filter(name => name.startsWith("ja/")))
    for (const [tag, link] of read(path).matchAll(/<a [^>]*href="(\/[^"#.]*)"[^>]*>/g)) if (!/^\/ja(\/|$)/.test(link) && !tag.includes('hreflang="en"')) leaving.add(`${link} in ${path}`);
  assert.deepEqual([...leaving].slice(0, 10), []);
  const answer = await ask("/ja/nothing-here");
  assert.equal(answer.status, 404);
  assert.match(await answer.text(), /<html lang="ja"/);
});
