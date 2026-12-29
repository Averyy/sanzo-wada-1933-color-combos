import type { APIRoute } from "astro";
import table from "../../../../dataset/measurements.csv?raw";
import { file } from "../../lib/files";

export const GET: APIRoute = () => file("csv", table);
