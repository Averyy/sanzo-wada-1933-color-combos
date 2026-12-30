import type { APIRoute, GetStaticPaths } from "astro";
import { byNumber } from "../lib/book";
import { colorsDocument, combinationDocument, combinationsDocument, guide } from "../lib/documents";
import { file } from "../lib/files";
import { prose, proseDocument } from "../lib/prose";

export const getStaticPaths = (() => [
  { params: { page: "index" }, props: { text: guide() } },
  { params: { page: "combinations" }, props: { text: combinationsDocument() } },
  { params: { page: "colors" }, props: { text: colorsDocument() } },
  ...Object.keys(prose.en).map(name => ({ params: { page: name }, props: { text: proseDocument(name) } })),
  ...[...byNumber].map(([number, combination]) => ({ params: { page: String(number) }, props: { text: combinationDocument(combination) } })),
]) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => file("md", props.text);
