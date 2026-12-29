import type { APIRoute, GetStaticPaths } from "astro";
import { combinations } from "../../lib/book";
import { combinationData } from "../../lib/documents";
import { json } from "../../lib/files";

export const getStaticPaths = (() => combinations.map(c => ({ params: { id: c.id }, props: { data: combinationData(c) } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => json(props.data);
