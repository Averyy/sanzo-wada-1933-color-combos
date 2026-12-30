import { words as say } from "./words";

const SHOWN = 1600;
const waiting = new WeakMap<HTMLElement, number>();
let said: HTMLElement | null = null;

function announce(text: string) {
  if (!said) {
    said = document.createElement("p");
    said.className = "hidden";
    said.setAttribute("role", "status");
    document.body.append(said);
  }
  said.textContent = text;
}

function select(text: string) {
  const field = document.createElement("textarea");
  field.value = text;
  field.className = "hidden";
  document.body.append(field);
  field.select();
  const done = document.execCommand("copy");
  field.remove();
  return done;
}

export async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return select(text);
  }
}

document.addEventListener("click", async event => {
  const button = (event.target as Element).closest<HTMLElement>("[data-copy]");
  if (!button) return;
  const words = button.querySelector<HTMLElement>("[data-word]") ?? button;
  const before = button.dataset.before ?? (button.dataset.before = words.textContent ?? "");
  const done = await copy(button.dataset.copy!);
  words.textContent = done ? say.copied : say.again;
  button.toggleAttribute("data-done", done);
  announce(done ? say.copyDone(button.dataset.copy!) : say.failed);
  if (done) button.dispatchEvent(new CustomEvent("copied", { bubbles: true }));
  window.clearTimeout(waiting.get(button));
  waiting.set(
    button,
    window.setTimeout(() => {
      words.textContent = before;
      button.removeAttribute("data-done");
    }, SHOWN),
  );
});
