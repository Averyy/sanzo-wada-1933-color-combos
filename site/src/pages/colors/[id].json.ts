import type { APIRoute, GetStaticPaths } from "astro";
import { colors } from "../../lib/book";
import { colorData } from "../../lib/documents";
import { json } from "../../lib/files";

export const getStaticPaths = (() => colors.map(c => ({ params: { id: c.id }, props: { data: colorData(c) } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => json(props.data);
