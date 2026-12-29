import type { APIRoute } from "astro";
import { guide } from "../lib/documents";
import { file } from "../lib/files";

export const GET: APIRoute = () => file("txt", guide());
