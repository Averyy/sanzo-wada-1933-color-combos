import { families } from "./families";
import { isHex, isShortHex, isUnfinished } from "./hex";
import { words as say } from "./words";
import { closest, nearest, readHex, readsAlone, toLab } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";

interface Paint {
  id: number;
  english: string;
  hex: string;
  japanese: string;
  lab: number[];
}

interface Item {
  element: HTMLElement;
  at: number;
  inBook: number;
  size: string;
  colors: Paint[];
  families: Map<string, number>;
  number: string;
  own: string;
  text: boolean;
  words: string;
}

interface Answer {
  rank: (item: Item) => number | undefined;
  reads: (item: Item) => boolean;
  color?: { hex: string; paint: string };
}

const form = document.querySelector<HTMLFormElement>(".tools")!;
const sheet = document.querySelector<HTMLElement>(".page")!;
const list = sheet.querySelector<HTMLElement>(".sheets")!;
const field = form.querySelector<HTMLInputElement>("[name=q]")!;
const frame = field.closest<HTMLElement>(".field")!;
const found = sheet.querySelector<HTMLElement>("[data-found]")!;
const kinds = form.querySelectorAll("[name=size]").length;
const family = families(form);

const paints: Paint[] = (JSON.parse(document.getElementById("colors")!.textContent!) as string[][]).map(([english, hex, japanese], id) => ({ id, english, hex, japanese, lab: toLab(hex) }));
const read = (text: string) => text.normalize("NFKC").trim();
const plain = (text: string) => read(text).toLowerCase().replace(/[‘’]/g, "'").replace(/[\u30a1-\u30f6]/g, letter => String.fromCharCode(letter.charCodeAt(0) - 0x60));
const familyNames = new Map([...form.querySelectorAll<HTMLInputElement>("[name=family][data-name]")].map(input => [input.value, input.dataset.name]));
const items: Item[] = [...list.children].map((child, at) => {
  const element = child as HTMLElement;
  const { place, size, colors, families: parts, moods, number = "", text } = element.dataset;
  const used = colors!.split(" ").map(id => paints[Number(id)]);
  const label = element.querySelector(".name")!.textContent!;
  return {
    element,
    at,
    inBook: Number(place),
    size: size!,
    colors: used,
    families: new Map(parts!.split(" ").map(part => part.split(":")).map(([name, share]) => [name, Number(share)])),
    number,
    own: label.match(/\d+/g)!.at(-1)!,
    text: text !== undefined,
    words: plain([label, ...used.map(({ english, japanese }) => `${english} ${japanese}`), parts, ...parts!.split(" ").map(part => familyNames.get(part.split(":")[0])), moods].join(" ")),
  };
});

const chosen = (name: string) => [...form.querySelectorAll<HTMLInputElement>(`[name=${name}]:checked`)].map(input => input.value).filter(Boolean);
function asked(text: string): Answer {
  const reads = (item: Item) => item.text;
  const number = text.match(/^(?:no\.?\s*)?(\d{1,3})番?$/i)?.[1];
  if (isHex(text)) {
    const hex = readHex(text)!;
    const [{ color }] = nearest(hex, paints, 1);
    const near = new Map<HTMLElement, { distance: number; text: boolean }>(closest(items, hex).map((c: any) => [c.element, { distance: c.distance, text: readsAlone(c) }]));
    return { rank: item => near.get(item.element)?.distance, reads: item => near.get(item.element)!.text, color: { hex, paint: say.paint(color.english, color.hex) } };
  }
  if (number) return { rank: item => (item.number === String(Number(number)) ? 0 : item.own === String(Number(number)) ? 1 : undefined), reads };
  if ((text.length < 2 && !/\p{Script=Han}/u.test(text)) || isUnfinished(text)) return { rank: () => 0, reads };
  const words = plain(text).split(/[\s,、]+/).filter(Boolean);
  return { rank: item => (words.every(word => (/^\d+[月番色]/.test(word) ? new RegExp(`(?<!\\d)${word.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&")}`, "u").test(item.words) : item.words.includes(word))) ? 0 : undefined), reads };
}

let moved: Item[] = [];

function arrange(results: Item[]) {
  const shown = new Set(results);
  for (const item of items) if (item.element.hidden === shown.has(item)) item.element.hidden = !shown.has(item);
  const inPlace = results.every((item, i) => !i || results[i - 1].at < item.at);
  if (inPlace && !moved.length) return;
  for (const item of moved.sort((a, b) => b.at - a.at)) list.insertBefore(item.element, items[item.at + 1]?.element ?? null);
  moved = inPlace ? [] : [...results];
  if (moved.length) list.prepend(...moved.map(item => item.element));
}

function show() {
  cancelAnimationFrame(waiting);
  clearTimeout(pause);
  waiting = 0;
  const text = read(field.value);
  field.setCustomValidity(isUnfinished(text) ? say.unfinished : "");
  const sizes = chosen("size");
  const readable = chosen("text").length > 0;
  const part = family.chosen();
  const { rank, reads, color } = asked(text);
  const right = (item: Item) => !sizes.length || sizes.length === kinds || sizes.includes(item.size);
  const near = items.filter(item => rank(item) !== undefined && (!part || item.families.has(part)));
  const results = near.filter(item => right(item) && (!readable || reads(item)));
  const all = results.length === items.length;
  if (!all) results.sort((a, b) => rank(a)! - rank(b)! || (part ? b.families.get(part)! - a.families.get(part)! : 0) || a.inBook - b.inBook);
  arrange(results);
  form.querySelectorAll<HTMLElement>("[data-for]").forEach(output => {
    const kind = output.dataset.for!;
    output.textContent = String(near.filter(item => (kind === "text" ? right(item) && reads(item) : item.size === kind && (!readable || reads(item)))).length);
  });
  frame.classList.toggle("color", Boolean(color));
  if (color) frame.style.setProperty("--brand", color.hex);
  const number = results.length ? say.results(results.length) : say.nothing;
  found.parentElement!.hidden = all;
  found.textContent = all ? "" : color && results.length ? say.closest(number, color.paint) : number;
  remember(text, sizes, readable, part);
}

let waiting = 0;
let pause = 0;

function change() {
  show();
  if (sheet.getBoundingClientRect().top < 0) sheet.scrollIntoView({ block: "start", behavior: "instant" });
}

function soon() {
  waiting ||= requestAnimationFrame(change);
}

function remember(text: string, sizes: string[], readable: boolean, part?: string) {
  const parts = new URLSearchParams();
  if (text && !isUnfinished(text)) parts.set("q", text);
  sizes.forEach(size => parts.append("size", size));
  if (part) parts.set("family", part);
  if (readable) parts.set("text", "1");
  const query = parts.toString();
  history.replaceState(history.state, "", query ? `?${query}` : location.pathname);
}

form.addEventListener("change", event => event.target !== field && change());
form.addEventListener("submit", event => {
  event.preventDefault();
  field.blur();
  show();
  if (found.parentElement!.hidden) return;
  const first = list.querySelector<HTMLElement>("li:not([hidden])") ?? found;
  const { top, bottom } = first.getBoundingClientRect();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (top < 0 || bottom > innerHeight) sheet.scrollIntoView({ block: "start", behavior: still || top < 0 ? "instant" : "smooth" });
  sheet.focus({ preventScroll: true });
});
field.addEventListener("input", () => {
  clearTimeout(pause);
  if (isShortHex(read(field.value))) pause = window.setTimeout(change, 700);
  else soon();
});
document.querySelector("[data-reset]")!.addEventListener("click", () => {
  form.reset();
  family.name();
  change();
});

const start = new URLSearchParams(location.search);
if ([...start.keys()].length) {
  field.value = start.get("q") ?? "";
  form.querySelectorAll<HTMLInputElement>("[type=checkbox], [type=radio]").forEach(input => (input.checked = start.getAll(input.name).includes(input.value)));
  if (!family.chosen()) family.clear();
  family.name();
}
show();
