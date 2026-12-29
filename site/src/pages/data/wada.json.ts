import type { APIRoute } from "astro";
import dataset from "../../../../dataset/wada.json?raw";
import { file } from "../../lib/files";

export const GET: APIRoute = () => file("json", dataset);
