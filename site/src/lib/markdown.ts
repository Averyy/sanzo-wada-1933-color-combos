export const address = (path: string) => new URL(path, import.meta.env.SITE).href;
export const page = (path: string) => address(`${path}.md`);
export const rows = (header: string[], body: string[][]) => [header, header.map(() => "---"), ...body].map(cells => `| ${cells.join(" | ")} |`).join("\n");
export const document = (...parts: (string | false | null | undefined)[]) => `${parts.filter(Boolean).join("\n\n")}\n`;