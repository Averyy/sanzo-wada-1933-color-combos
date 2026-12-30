import type { APIRoute } from "astro";
import table from "../../../../plugin/skills/sanzo-wada-colors/references/combinations.csv?raw";
import { file } from "../../lib/files";

export const GET: APIRoute = () => file("csv", table);
