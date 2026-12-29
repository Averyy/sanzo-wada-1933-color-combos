const bar = document.querySelector<HTMLElement>(".bar")!;
const links = new Map([...bar.querySelectorAll("a")].map(link => [link.hash.slice(1), link]));
const sections = [...links.keys()].map(id => document.getElementById(id)!);
let marked: HTMLAnchorElement | undefined;
let waiting = 0;

const top = (section: HTMLElement) => section.getBoundingClientRect().top;

function current() {
  const edge = bar.getBoundingClientRect().bottom;
  if (scrollY + innerHeight < document.documentElement.scrollHeight - 2) return sections.findLast(section => top(section) <= edge + innerHeight * 0.25);
  const asked = sections.find(section => `#${section.id}` === location.hash);
  return asked && top(asked) > edge - 48 ? asked : sections.at(-1);
}

function mark() {
  waiting = 0;
  const section = current();
  const link = section && links.get(section.id);
  if (link === marked) return;
  marked?.removeAttribute("aria-current");
  link?.setAttribute("aria-current", "true");
  marked = link;
}

const soon = () => (waiting ||= requestAnimationFrame(mark));
addEventListener("scroll", soon, { passive: true });
addEventListener("resize", soon);
addEventListener("hashchange", soon);
mark();
