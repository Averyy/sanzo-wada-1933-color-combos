interface Turn {
  path: string;
  label: string;
  wing: string;
  tip: string;
  ground: string;
}

const EVERY = 2000;

const crane = document.querySelector<HTMLElement>(".crane")!;
const link = crane.querySelector("a")!;
const turns: Turn[] = JSON.parse(crane.dataset.turns!);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const mouse = matchMedia("(hover: hover)");
let at = 0;
let seen = false;
let timer = 0;

function show({ path, label, wing, tip, ground }: Turn) {
  crane.style.setProperty("--wing", wing);
  crane.style.setProperty("--tip", tip);
  crane.style.setProperty("--ground", ground);
  link.href = path;
  link.textContent = label;
}

function run() {
  window.clearInterval(timer);
  const held = (mouse.matches && crane.matches(":hover")) || crane.contains(document.activeElement);
  if (seen && !held && !still.matches && !document.hidden) timer = window.setInterval(() => show(turns[(at = (at + 1) % turns.length)]), EVERY);
}

new IntersectionObserver(([entry]) => {
  seen = entry.isIntersecting;
  run();
}, { threshold: 0.35 }).observe(crane);

for (const name of ["pointerenter", "pointerleave", "focusin"]) crane.addEventListener(name, run);
crane.addEventListener("focusout", () => requestAnimationFrame(run));
document.addEventListener("visibilitychange", run);
still.addEventListener("change", run);
