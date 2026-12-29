import type { APIRoute } from "astro";
import { answer } from "../../lib/files";
import { hexFrom, nearDocument, notHex } from "../../lib/near";

export const prerender = false;

export const GET: APIRoute = ({ params }) => {
  const hex = hexFrom(params.hex);
  return hex ? answer("md", nearDocument(hex)) : answer("md", notHex(), 404);
};
