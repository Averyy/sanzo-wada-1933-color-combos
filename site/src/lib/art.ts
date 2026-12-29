const files = import.meta.glob<{ default: ImageMetadata }>("../art/*.{webp,avif}", { eager: true });

function sizesOf(name: string, type: string) {
  return Object.entries(files)
    .filter(([path]) => new RegExp(`/${name}-\\d+\\.${type}$`).test(path))
    .map(([, { default: image }]) => image)
    .sort((a, b) => a.width - b.width);
}

const srcset = (sizes: ImageMetadata[]) => sizes.map(({ src, width }) => `${src} ${width}w`).join(", ");

export function art(name: string) {
  const sizes = sizesOf(name, "webp");
  const [first] = sizes;
  return { src: first.src, srcset: srcset(sizes), width: first.width, height: first.height };
}

export const avif = (name: string) => ({ type: "image/avif", srcset: srcset(sizesOf(name, "avif")) });
