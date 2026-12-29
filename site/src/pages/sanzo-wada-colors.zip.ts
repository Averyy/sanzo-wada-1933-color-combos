import type { APIRoute } from "astro";
import { file } from "../lib/files";
import { zip } from "../lib/package";

export const GET: APIRoute = () => file("zip", zip);
