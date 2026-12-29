import { type Color, type Combination, type List, TOTAL } from "./book";
import { address } from "./markdown";

type Thing = Record<string, unknown>;

const PAINTER = address("/about#sanzo-wada");
const BOOK = address("/about#book");
const SITE = address("/#site");

export const website = (): Thing => ({
  "@type": "WebSite",
  "@id": SITE,
  name: "Wada 1933",
  alternateName: ["配色總鑑", "wada1933.com"],
  url: address("/"),
  about: { "@id": BOOK },
});

export const painter = (): Thing => ({
  "@type": "Person",
  "@id": PAINTER,
  name: "Sanzo Wada",
  alternateName: ["和田三造", "Wada Sanzō"],
  birthDate: "1883-03-03",
  deathDate: "1967-08-22",
  jobTitle: "Painter",
  award: "Academy Award for Costume Design (Color), Gate of Hell, 1955",
  sameAs: ["https://en.wikipedia.org/wiki/Sanzo_Wada", "https://ja.wikipedia.org/wiki/%E5%92%8C%E7%94%B0%E4%B8%89%E9%80%A0"],
});

export const book = (): Thing => ({
  "@type": "Book",
  "@id": BOOK,
  name: "Haishoku Sōkan",
  alternateName: ["配色總鑑", "配色総鑑", "Haishoku Sokan", "Haishoku Soukan"],
  editor: { "@id": PAINTER },
  publisher: { "@type": "Organization", name: "Hakubisha" },
  datePublished: "1933",
  inLanguage: ["ja", "en"],
  url: address("/about"),
  workExample: [
    { "@type": "Book", name: "A Dictionary of Color Combinations", alternateName: "配色事典", isbn: "9784861522475", datePublished: "2010", publisher: { "@type": "Organization", name: "Seigensha" } },
    { "@type": "Book", name: "A Dictionary of Color Combinations Vol. 2", isbn: "9784861527722", datePublished: "2020", publisher: { "@type": "Organization", name: "Seigensha" } },
  ],
});

export const dataset = (): Thing => ({
  "@type": "Dataset",
  "@id": address("/#dataset"),
  name: "Haishoku Sōkan, measured",
  description: `${TOTAL.combinations} color combinations and ${TOTAL.colors} named colors from Sanzo Wada's Haishoku Sōkan (1933-35), the book behind A Dictionary of Color Combinations. 2,719 paper chips were measured in four original copies and corrected with 35 color charts.`,
  url: address("/agents"),
  keywords: ["color combinations", "Sanzo Wada", "Haishoku Sōkan", "A Dictionary of Color Combinations", "color palettes", "Japanese colors"],
  isBasedOn: { "@id": BOOK },
  temporalCoverage: "1933/1935",
  creator: { "@type": "Organization", name: "Wada 1933", url: address("/") },
  variableMeasured: ["sRGB hex", "CIELAB (D50)", "OKLCH"],
  measurementTechnique: "Photographs of the original paper, corrected with the color chart photographed beside each volume",
  distribution: [
    { "@type": "DataDownload", name: "Everything", encodingFormat: "application/json", contentUrl: address("/data/wada.json") },
    { "@type": "DataDownload", name: "Combinations", encodingFormat: "text/csv", contentUrl: address("/data/combinations.csv") },
    { "@type": "DataDownload", name: "Colors", encodingFormat: "text/csv", contentUrl: address("/data/colors.csv") },
    { "@type": "DataDownload", name: "Measured chips", encodingFormat: "text/csv", contentUrl: address("/data/measurements.csv") },
  ],
});

export const trail = (...steps: [string, string][]): Thing => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Wada 1933", "/"] as [string, string], ...steps].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: address(path) })),
});

export const listed = (name: string, items: { name: string; path: string }[]): Thing => ({
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, url: address(item.path) })),
});

export const combinationThing = (c: Combination): Thing => ({
  "@type": "CreativeWork",
  "@id": address(`/combinations/${c.id}`),
  name: c.title,
  alternateName: c.number ? [c.label, `Sanzo Wada color combination ${c.number}`] : c.label,
  url: address(`/combinations/${c.id}`),
  isPartOf: { "@id": BOOK },
  creator: { "@id": PAINTER },
  keywords: c.colors.map(k => `${k.english} ${k.hex}`),
  sameAs: c.scans.map(s => s.url),
});

export const colorThing = (c: Color): Thing => ({
  "@type": "DefinedTerm",
  "@id": address(`/colors/${c.id}`),
  name: c.english,
  alternateName: [c.japanese, c.reading],
  description: `${c.hex}. ${c.japanese} (${c.reading}) says "${c.meaning}".`,
  termCode: c.hex,
  url: address(`/colors/${c.id}`),
  inDefinedTermSet: address("/colors"),
});

export const listThing = (list: List): Thing => listed(list.title, list.combinations.map(c => ({ name: c.title, path: `/combinations/${c.id}` })));
