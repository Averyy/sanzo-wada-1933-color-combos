import type { APIRoute } from "astro";
import { file } from "../../../lib/files";
import { tarball } from "../../../lib/package";

export const GET: APIRoute = () => file("gz", tarball);
