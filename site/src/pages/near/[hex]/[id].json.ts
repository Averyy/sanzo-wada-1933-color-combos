import type { APIRoute } from "astro";
import { answer } from "../../../lib/files";
import { hexFrom, isCombination, placedData } from "../../../lib/near";

export const prerender = false;

export const GET: APIRoute = ({ params }) => {
  const hex = hexFrom(params.hex);
  return hex && isCombination(params.id)
    ? answer("json", `${JSON.stringify(placedData(hex, params.id!), null, 1)}\n`)
    : answer("json", `${JSON.stringify({ error: "Use the six digits of a hex value and the id of a combination, as in /near/0E7C66/four-color-2.json." })}\n`, 404);
};
