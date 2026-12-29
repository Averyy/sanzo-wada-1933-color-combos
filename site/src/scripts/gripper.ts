const CONTACT = 1100;
const LENGTH = CONTACT + 430;
const REST = 940;
const CLEAR = 442;
const ARRIVAL = 960;
const AWAY = -300;
const FRONT = [[CONTACT, 30], [CONTACT + 30, 215], [CONTACT + 110, 570], [CONTACT + 195, 905], [CONTACT + 285, 1320], [CONTACT + 365, 1790], [LENGTH, 3300]];

const WRIST = [[0, 0], [126, -1.5], [367, 1.15], [640, 0], [900, -0.85], [1070, 0]];
const JAWS = [[96, 0], [280, 7.2], [831, 7.2], [CONTACT, 0.55], [1132, 0]];
const TRAIL = [[0, 0], [330, -0.09], [875, 1.055], [1030, 1]];
const FLICK = [[0, 0], [160, -2.3], [465, 1.45], [737, -0.35], [ARRIVAL, 0]];
const DRAW = [[0, 0], [205, 1]];
const OPEN = [[168, 0], [586, 1.048], [802, 1]];
const DELAY = 42;
const HURRY = 3;

const gripper = document.querySelector<HTMLElement>(".gripper")!;
const scene = gripper.parentElement!;
const turns: string[][] = JSON.parse(gripper.dataset.turns!);
const lean = Number(gripper.dataset.lean) * Math.PI / 180;
const cards = Array.from(gripper.querySelectorAll<HTMLElement>("[data-seat]"));
const seats = cards.map(card => [0, 0, Number(card.dataset.seat)]);
const step = Number(gripper.dataset.step);
const drop = gripper.dataset.drop!.split(",").map(Number);
const last = seats.length - 1;
const jaws = Array.from(gripper.querySelectorAll<SVGElement | HTMLImageElement>("[data-jaw]"));
let [worn, next] = gripper.querySelectorAll<HTMLElement>("[data-coat]");

const RETURN = [
  [148, ...seats[0], 1, 1, 0],
  [232, -111, 12, -1, 1, 0.93, 16],
  [310, -244, 74, -6, 0.995, 0.67, 49],
  [CLEAR, -300, 288, -8, 0.976, 0.24, 124],
  [495, -304, 306, -4, 0.97, 0.29, 99],
  [636, -210, 130, 14, 0.966, 0.63, 24],
  [803, -70, 10, last * step * 0.6, 0.988, 0.93, 0],
  [995, 0, 0, last * step + 3, 1, 1, 0],
  [1180, ...seats[last], 1, 1, 0],
];
const TAKE = [
  [0, ...seats[1], 1, 1, 0],
  [330, 0, 0, step * 1.09, 1, 1, 0],
  [596, 0, 0, step * 0.79, 1, 0.99, 6],
  [765, -8, 2, step * 0.24, 1, 0.96, 14],
  [899, -4, 3, -1.65, 1, 0.985, 7],
  [987, 2, 1, -0.42, 1, 1, 0],
  [1068, 0, -2, 0, 1, 1, 0],
  [CONTACT, 0, -2, 0, 1, 1, 0],
  [1132, ...seats[0], 1, 1, 0],
];

function slope(a: number, b: number) {
  return a * b > 0 ? 2 * a * b / (a + b) : 0;
}

function sample(keys: number[][], t: number, linear = false) {
  const i = keys.findIndex(key => key[0] > t);
  if (i === 0) return keys[0].slice(1);
  if (i < 0) return keys[keys.length - 1].slice(1);
  const a = keys[i - 1], b = keys[i];
  const duration = b[0] - a[0];
  const u = (t - a[0]) / duration;
  return a.slice(1).map((v, j) => {
    const k = j + 1;
    const delta = b[k] - v;
    if (linear) return v + delta * u;
    const secant = (left: number[], right: number[]) => (right[k] - left[k]) / (right[0] - left[0]);
    const d = delta / duration;
    const enter = i > 1 ? slope(secant(keys[i - 2], a), d) : 0;
    const exit = i + 1 < keys.length ? slope(d, secant(b, keys[i + 1])) : 0;
    return v + delta * u * u * (3 - 2 * u) + duration * u * (1 - u) * ((1 - u) * enter - u * exit);
  });
}

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const unit = (v: number) => `calc(${v} * var(--k))`;

function place(slot: number, [x, y, angle, sx = 1, sy = 1, lift = 0]: number[], layer: number, opacity = 1) {
  const card = cards[slot];
  const cast = card.firstElementChild as HTMLElement;
  card.style.zIndex = String(layer);
  card.style.transform = `translate(${unit(x)}, ${unit(y)}) rotate(${angle}deg) scale(${sx}, ${sy})`;
  const a = angle * Math.PI / 180;
  const dx = drop[0] + lift * 0.1, dy = drop[1] + lift * 0.45;
  cast.style.transform = `translate(${unit((dx * Math.cos(a) + dy * Math.sin(a)) / sx)}, ${unit((dy * Math.cos(a) - dx * Math.sin(a)) / sy)})`;
  cast.style.opacity = String(opacity * (1 - lift / 270));
}

const LEVEL = 0.001;

function machine(tilt: number, opening: number) {
  gripper.style.transform = `rotate(${tilt || LEVEL}deg)`;
  for (const jaw of jaws) jaw.style.transform = `rotate(${(opening || LEVEL) * Number(jaw.dataset.jaw)}deg)`;
}

function arrive(t: number) {
  machine(sample(FLICK, t)[0], 0);
  for (let i = 1; i <= last; i++) {
    const time = t - DELAY * (last - i);
    const draw = sample(DRAW, time)[0];
    const open = sample(OPEN, time)[0];
    place(i, mix(seats[0], seats[i], open), cards.length - i, draw);
  }
}

function shuffle(t: number, from: number) {
  machine(sample(WRIST, t)[0], sample(JAWS, t)[0]);
  place(from, sample(RETURN, t), t < CLEAR ? cards.length : 1);
  place((from + 1) % cards.length, sample(TAKE, t), t < CLEAR ? last : cards.length);
  for (let i = 2; i <= last; i++) {
    const progress = sample(TRAIL, t - DELAY * (i - 1))[0];
    place((from + i) % cards.length, mix(seats[i], seats[i - 1], progress), cards.length - i + Number(t >= CLEAR));
  }
}

const still = matchMedia("(prefers-reduced-motion: reduce)");
let at = 0;
let seen = false;
let ready = false;
let packed = gripper.hasAttribute("data-packed");
let frame = 0;
let timer = 0;
let running = false;
let asked = false;
let elapsed = 0;
let scale = 0;

function paint(coat: HTMLElement, index: number) {
  turns[index].forEach((hex, i) => coat.style.setProperty(`--${"abc"[i]}`, hex));
}

function spread(front: number) {
  const pixels = front * scale;
  const x = Math.round(pixels * Math.cos(lean)) / devicePixelRatio;
  const y = Math.round(pixels * Math.sin(lean)) / devicePixelRatio;
  next.style.transform = `translate(${x}px, ${y}px)`;
  (next.firstElementChild as HTMLElement).style.transform = `translate(${-x}px, ${-y}px)`;
}

function finish() {
  cancelAnimationFrame(frame);
  running = packed = false;
  gripper.removeAttribute("data-packed");
  machine(0, 0);
  seats.forEach((seat, i) => place((at + i) % cards.length, seat, cards.length - i));
  paint(worn, at);
  worn.style.clipPath = worn.style.transform = worn.style.zIndex = "";
  (worn.firstElementChild as HTMLElement).style.transform = "";
  worn.style.visibility = "visible";
  paint(next, (at + 1) % cards.length);
  spread(AWAY);
  next.style.clipPath = "var(--flow)";
  next.style.zIndex = "1";
  next.style.visibility = "visible";
  schedule();
}

function play(intro: boolean) {
  let before: number | undefined;
  let settled = false;
  running = true;
  elapsed = 0;
  const tick = (now: number) => {
    elapsed += (now - (before ?? now)) * (asked ? HURRY : 1);
    before = now;
    if (intro) {
      arrive(elapsed);
      gripper.removeAttribute("data-packed");
      if (elapsed >= ARRIVAL) return finish();
    } else {
      if (elapsed >= LENGTH) {
        at = (at + 1) % cards.length;
        [worn, next] = [next, worn];
        return finish();
      }
      if (!settled) {
        shuffle(elapsed, at);
        settled = elapsed >= RETURN[RETURN.length - 1][0];
      }
      if (elapsed >= CONTACT) spread(sample(FRONT, elapsed, true)[0]);
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

function schedule() {
  window.clearTimeout(timer);
  if (!ready || running || still.matches || !seen || document.hidden) return;
  if (packed) return play(true);
  if (asked) {
    asked = false;
    return play(false);
  }
  timer = window.setTimeout(() => play(false), REST);
}

function interrupt() {
  if (running && !packed && elapsed >= CLEAR) at = (at + 1) % cards.length;
  finish();
}

function measure() {
  scale = next.offsetWidth * devicePixelRatio / 1000;
  if (!packed) spread(running && elapsed >= CONTACT ? sample(FRONT, elapsed, true)[0] : AWAY);
}

measure();
if (still.matches || !packed) finish();
const images = Array.from(gripper.querySelectorAll("img"));
Promise.all(images.map(image => image.decode())).then(() => {
  ready = true;
  schedule();
}, () => finish());

new IntersectionObserver(([entry]) => {
  seen = entry.isIntersecting;
  if (!seen && running) interrupt();
  else schedule();
}).observe(scene);

scene.addEventListener("click", () => {
  if (still.matches) {
    at = (at + 1) % cards.length;
    return finish();
  }
  asked = true;
  schedule();
});
window.addEventListener("resize", measure);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && running) interrupt();
  else schedule();
});
still.addEventListener("change", () => {
  if (still.matches) interrupt();
  else schedule();
});
