import type { APIRoute } from "astro";
import { answer } from "../../../lib/files";
import { hexFrom, isCombination, notCombination, notHex, placedDocument } from "../../../lib/near";

export const prerender = false;

export const GET: APIRoute = ({ params }) => {
  const hex = hexFrom(params.hex);
  if (!hex) return answer("md", notHex(), 404);
  return isCombination(params.id) ? answer("md", placedDocument(hex, params.id!)) : answer("md", notCombination(hex), 404);
};
