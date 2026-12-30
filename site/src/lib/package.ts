import { createHash } from "node:crypto";
import { crc32, deflateRawSync, gzipSync } from "node:zlib";

export const NAME = "sanzo-wada-colors";

interface File {
  path: string;
  data: Buffer;
}

const sources = import.meta.glob("../../../plugin/skills/sanzo-wada-colors/**/*.{md,mjs,csv}", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const files: File[] = Object.entries(sources)
  .map(([path, text]) => ({ path: path.split(`${NAME}/`)[1], data: Buffer.from(text, "utf8") }))
  .sort((a, b) => (a.path < b.path ? -1 : 1));

const front = files.find(f => f.path === "SKILL.md")!.data.toString("utf8");
export const description = front.match(/^description: (.+)$/m)![1];

function tarEntry({ path, data }: File) {
  const head = Buffer.alloc(512);
  const octal = (value: number, length: number) => `${value.toString(8).padStart(length - 1, "0")}\0`;
  head.write(path, 0);
  head.write(octal(0o644, 8), 100);
  head.write(octal(0, 8), 108);
  head.write(octal(0, 8), 116);
  head.write(octal(data.length, 12), 124);
  head.write(octal(0, 12), 136);
  head.write("        ", 148);
  head.write("0", 156);
  head.write("ustar\u000000", 257);
  const sum = head.reduce((total, byte) => total + byte, 0);
  head.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148);
  return Buffer.concat([head, data, Buffer.alloc((512 - (data.length % 512)) % 512)]);
}

export const tarball = gzipSync(Buffer.concat([...files.map(tarEntry), Buffer.alloc(1024)]), { level: 9 });
export const digest = `sha256:${createHash("sha256").update(tarball).digest("hex")}`;

const DEFLATE = 8;
const UTF8_NAMES = 0x0800;
const JANUARY_2025 = 0x5a21;
const READABLE_FILE = (0o100644 << 16) >>> 0;

function zipped(entries: File[]) {
  const parts: Buffer[] = [];
  const index: Buffer[] = [];
  let at = 0;
  for (const { path, data } of entries) {
    const name = Buffer.from(path, "utf8");
    const packed = deflateRawSync(data, { level: 9 });
    const shared = Buffer.alloc(26);
    shared.writeUInt16LE(20, 0);
    shared.writeUInt16LE(UTF8_NAMES, 2);
    shared.writeUInt16LE(DEFLATE, 4);
    shared.writeUInt16LE(JANUARY_2025, 8);
    shared.writeUInt32LE(crc32(data), 10);
    shared.writeUInt32LE(packed.length, 14);
    shared.writeUInt32LE(data.length, 18);
    shared.writeUInt16LE(name.length, 22);
    const local = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), shared, name, packed]);
    const place = Buffer.alloc(14);
    place.writeUInt32LE(READABLE_FILE, 6);
    place.writeUInt32LE(at, 10);
    index.push(Buffer.concat([Buffer.from([0x50, 0x4b, 1, 2, 20, 3]), shared, place, name]));
    parts.push(local);
    at += local.length;
  }
  const directory = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, directory, end]);
}

export const zip = zipped(files.map(f => ({ ...f, path: `${NAME}/${f.path}` })));
