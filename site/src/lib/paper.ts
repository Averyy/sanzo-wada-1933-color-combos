import list from "../data/paper.json";

interface Size {
  file: string;
  width: number;
  height: number;
}

type Cut = Record<"small" | "large", Size>;

const paper = list as Record<string, Cut & { copy: string; sheet?: Cut }>;

export const sheet = (id: string) => picture(id, paper[id].sheet);

export function picture(id: string, { small, large }: Cut = paper[id]) {
  const at = ({ file }: Size) => `/paper/${file}`;
  return { src: at(small), srcset: `${at(small)} ${small.width}w, ${at(large)} ${large.width}w`, width: small.width, height: small.height };
}
