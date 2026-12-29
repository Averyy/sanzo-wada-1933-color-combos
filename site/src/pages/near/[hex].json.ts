import type { APIRoute } from "astro";
import { answer } from "../../lib/files";
import { hexFrom, nearData } from "../../lib/near";

export const prerender = false;

export const GET: APIRoute = ({ params }) => {
  const hex = hexFrom(params.hex);
  return hex ? answer("json", `${JSON.stringify(nearData(hex), null, 1)}\n`) : answer("json", `${JSON.stringify({ error: "Use the six digits of a hex value, as in /near/0E7C66.json." })}\n`, 404);
};
