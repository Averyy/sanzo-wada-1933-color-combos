import type { APIRoute, GetStaticPaths } from "astro";
import { combinations, lists } from "../../lib/book";
import { combinationDocument, listDocument } from "../../lib/documents";
import { file } from "../../lib/files";

export const getStaticPaths = (() => [
  ...combinations.map(c => ({ params: { id: c.id }, props: { text: combinationDocument(c) } })),
  ...lists.map(l => ({ params: { id: l.id }, props: { text: listDocument(l) } })),
]) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => file("md", props.text);
