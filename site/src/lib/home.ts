import { combinations } from "./book";

export function palette(id: string) {
  const combination = combinations.find(c => c.id === id)!;
  return { combination, names: combination.colors.map(c => c.english), hexes: combination.colors.map(c => c.hex) };
}
