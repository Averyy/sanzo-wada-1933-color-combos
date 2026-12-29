import type { APIRoute } from "astro";
import { json } from "../../../lib/files";
import { NAME, description, digest } from "../../../lib/package";

export const GET: APIRoute = () =>
  json({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [{ name: NAME, type: "archive", description, url: `/.well-known/agent-skills/${NAME}.tar.gz`, digest }],
  });
