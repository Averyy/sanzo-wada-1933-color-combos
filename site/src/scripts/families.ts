export function families(root: HTMLElement) {
  const box = root.querySelector<HTMLElement>(".families")!;
  const said = box.querySelector<HTMLElement>("[data-family]")!;
  const inputs = [...box.querySelectorAll<HTMLInputElement>("[name=family]")];
  const [all, ...some] = inputs;
  const name = (input = some.find(f => f.checked)) => (said.textContent = input?.dataset.name ? ` ${input.dataset.name}` : "");

  box.addEventListener("pointerover", event => event.pointerType === "mouse" && name((event.target as Element).closest("label")?.querySelector("input") ?? undefined));
  box.addEventListener("pointerleave", () => name());
  box.addEventListener("change", () => name());

  return {
    chosen: () => some.find(f => f.checked)?.value,
    clear: () => {
      all.checked = true;
      name();
    },
    name,
  };
}
