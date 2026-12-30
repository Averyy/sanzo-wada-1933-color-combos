import { words } from "./words";

interface Turn {
  path: string;
  label: string;
  names: string;
  copy: string;
  paint: string;
  src: string;
  srcset: string;
}

const EVERY = 4000;
const FADE = 300;

const still = matchMedia("(prefers-reduced-motion: reduce)");
const mouse = matchMedia("(hover: hover)");

const tins = [...document.querySelectorAll<HTMLElement>("[data-tins]")].map(item => ({
  item,
  tin: item.querySelector<HTMLElement>(".tin")!,
  tag: item.querySelector<HTMLElement>(".tag")!,
  paper: item.querySelector<HTMLElement>(".sheet")!,
  turns: JSON.parse(item.dataset.tins!) as Turn[],
}));
type Tin = (typeof tins)[number];

const seen = new Set<Element>();
let at = 0;
let timer = 0;

function picture({ src, srcset }: Turn, like: HTMLImageElement) {
  const image = like.cloneNode() as HTMLImageElement;
  image.loading = "eager";
  image.srcset = srcset;
  image.src = src;
  return image;
}

function ahead(tin: Tin) {
  picture(tin.turns[(at + 1) % tin.turns.length], tin.paper.querySelector("img")!);
}

function show(tin: Tin) {
  const turn = tin.turns[at % tin.turns.length];
  tin.tin.style.cssText = turn.paint;
  for (const link of tin.tag.querySelectorAll("a")) link.href = turn.path;
  tin.tag.querySelector("h2 a")!.textContent = turn.label;
  tin.tag.querySelector(".names")!.textContent = turn.names;
  const button = tin.tag.querySelector<HTMLElement>("[data-copy]")!;
  button.dataset.copy = turn.copy;
  button.setAttribute("aria-label", words.copyColors(turn.label));

  const before = [...tin.paper.querySelectorAll("img")];
  const next = picture(turn, before[0]);
  const drop = () => before.forEach(image => image.remove());
  tin.paper.append(next);
  if (still.matches) drop();
  else {
    next.style.opacity = "0";
    next
      .decode()
      .catch(() => {})
      .then(() => {
        next.style.opacity = "";
        return next.animate({ opacity: [0, 1] }, { duration: FADE, easing: "ease-out" }).finished;
      })
      .then(drop, drop);
  }
}

function swap() {
  at++;
  tins.forEach(show);
  tins.forEach(ahead);
}

function held({ tag }: Tin) {
  return (mouse.matches && tag.matches(":hover")) || tag.contains(document.activeElement) || !!tag.querySelector("[data-done]");
}

function step() {
  if (!tins.some(held)) swap();
}

function run() {
  window.clearInterval(timer);
  if (!still.matches && !document.hidden && seen.size) timer = window.setInterval(step, EVERY);
}

const watch = new IntersectionObserver(entries => {
  if (!seen.size && entries.some(entry => entry.isIntersecting)) tins.forEach(ahead);
  for (const { target, isIntersecting } of entries) seen[isIntersecting ? "add" : "delete"](target);
  run();
}, { threshold: 0.35 });

for (const { tin } of tins) {
  watch.observe(tin);
  tin.addEventListener("click", () => {
    swap();
    run();
  });
}
document.addEventListener("visibilitychange", run);
still.addEventListener("change", run);
