const TYPES = {
  md: "text/markdown; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  json: "application/json; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  xml: "application/xml; charset=utf-8",
  gz: "application/gzip",
  zip: "application/zip",
};

export const file = (type: keyof typeof TYPES, body: string | Buffer) => new Response(typeof body === "string" ? body : new Uint8Array(body), { headers: { "Content-Type": TYPES[type] } });
export const json = (value: unknown, indent = 1) => file("json", `${JSON.stringify(value, null, indent)}\n`);

export const answer = (type: keyof typeof TYPES, body: string, status = 200) =>
  new Response(body, {
    status,
    headers: {
      "Content-Type": TYPES[type],
      "Access-Control-Allow-Origin": "*",
      "X-Robots-Tag": "noindex",
      "Cache-Control": status === 200 ? "public, max-age=3600, s-maxage=31536000" : "public, max-age=300",
    },
  });
