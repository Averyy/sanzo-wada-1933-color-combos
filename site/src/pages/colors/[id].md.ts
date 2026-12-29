import type { APIRoute, GetStaticPaths } from "astro";
import { colors } from "../../lib/book";
import { colorDocument } from "../../lib/documents";
import { file } from "../../lib/files";

export const getStaticPaths = (() => colors.map(c => ({ params: { id: c.id }, props: { text: colorDocument(c) } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => file("md", props.text);
