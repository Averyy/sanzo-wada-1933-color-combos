import { FAMILIES } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";
import { capital, colors } from "./book";

const PAINTS: Record<string, string> = {
  red: "spectrum-red",
  pink: "eosine-pink",
  orange: "yellow-orange",
  yellow: "yellow",
  brown: "brown",
  olive: "olive-green",
  green: "green",
  teal: "venice-green",
  blue: "blue",
  purple: "aconite-violet",
  black: "black",
  gray: "neutral-gray",
  white: "white",
};
const hex = (id: string) => colors.find(c => c.id === id)!.hex;

export const families = FAMILIES.map((id: string) => ({
  id,
  name: capital(id),
  fill: hex(PAINTS[id]),
}));
