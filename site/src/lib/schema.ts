import { type Color, type Combination, type List, TOTAL } from "./book";
import { full, kana, label, name as japanese, shortMeaning } from "./japanese";
import { type Language, translated } from "./language";
import { address } from "./markdown";

type Thing = Record<string, unknown>;

const titleOf = (c: Combination, lang: Language) => (lang === "ja" ? c.colors.map(japanese).join("、") : c.title);

const PAINTER = address("/about#sanzo-wada");
const BOOK = address("/about#book");
const SITE = address("/#site");

export const website = (lang: Language): Thing => ({
  "@type": "WebSite",
  "@id": lang === "ja" ? address("/ja#site") : SITE,
  name: "Wada 1933",
  alternateName: ["配色總鑑", "wada1933.com"],
  url: address(translated("/", lang)),
  inLanguage: lang,
  about: { "@id": BOOK },
});

export const page = (path: string, name: string, lang: Language): Thing => ({
  "@type": "WebPage",
  "@id": `${address(translated(path, lang))}#page`,
  url: address(translated(path, lang)),
  name,
  inLanguage: lang,
});

export const painter = (lang: Language): Thing => ({
  "@type": "Person",
  "@id": PAINTER,
  name: lang === "ja" ? "和田三造" : "Sanzo Wada",
  alternateName: lang === "ja" ? ["わださんぞう", "Sanzo Wada"] : ["和田三造", "Wada Sanzō"],
  birthDate: "1883-03-03",
  deathDate: "1967-08-22",
  jobTitle: lang === "ja" ? "画家" : "Painter",
  award: lang === "ja" ? "アカデミー賞 衣裳デザイン賞（カラー部門）『地獄門』1955年" : "Academy Award for Costume Design (Color), Gate of Hell, 1955",
  sameAs: ["https://en.wikipedia.org/wiki/Sanzo_Wada", "https://ja.wikipedia.org/wiki/%E5%92%8C%E7%94%B0%E4%B8%89%E9%80%A0"],
});

export const book = (lang: Language): Thing => ({
  "@type": "Book",
  "@id": BOOK,
  name: lang === "ja" ? "配色総鑑" : "Haishoku Sōkan",
  alternateName: lang === "ja" ? ["配色總鑑", "はいしょくそうかん", "Haishoku Sōkan"] : ["配色總鑑", "配色総鑑", "Haishoku Sokan", "Haishoku Soukan"],
  editor: { "@id": PAINTER },
  publisher: { "@type": "Organization", name: lang === "ja" ? "博美社" : "Hakubisha" },
  datePublished: "1933",
  inLanguage: ["ja", "en"],
  url: address(translated("/about", lang)),
  workExample: lang === "ja" ? [
    { "@type": "Book", name: "配色事典 大正・昭和の色彩ノート", alternateName: "A Dictionary of Color Combinations", isbn: "9784861522475", datePublished: "2010", publisher: { "@type": "Organization", name: "青幻舎" } },
    { "@type": "Book", name: "配色事典 応用編 大正・昭和の色彩と商品デザイン", isbn: "9784861527722", datePublished: "2020", publisher: { "@type": "Organization", name: "青幻舎" } },
  ] : [
    { "@type": "Book", name: "A Dictionary of Color Combinations", alternateName: "配色事典", isbn: "9784861522475", datePublished: "2010", publisher: { "@type": "Organization", name: "Seigensha" } },
    { "@type": "Book", name: "A Dictionary of Color Combinations Vol. 2", isbn: "9784861527722", datePublished: "2020", publisher: { "@type": "Organization", name: "Seigensha" } },
  ],
});

export const dataset = (lang: Language): Thing => ({
  "@type": "Dataset",
  "@id": address("/#dataset"),
  name: lang === "ja" ? "配色総鑑の測色データ" : "Haishoku Sōkan, measured",
  description: lang === "ja" ? `和田三造『配色総鑑』（1933〜35年）の${TOTAL.combinations}の配色と${TOTAL.colors}色。4組の原本で2,719の紙片を測り、35枚のカラーチャートで補正した値を収めています。『配色総鑑』は『配色事典』のもとになった本です。` : `${TOTAL.combinations} color combinations and ${TOTAL.colors} named colors from Sanzo Wada's Haishoku Sōkan (1933-35), the book behind A Dictionary of Color Combinations. 2,719 paper chips were measured in four original copies and corrected with 35 color charts.`,
  url: address(translated("/agents", lang)),
  keywords: lang === "ja" ? ["配色", "和田三造", "配色総鑑", "配色事典", "配色パターン", "カラーコード", "和色"] : ["color combinations", "Sanzo Wada", "Haishoku Sōkan", "A Dictionary of Color Combinations", "color palettes", "Japanese colors"],
  isBasedOn: { "@id": BOOK },
  temporalCoverage: "1933/1935",
  creator: { "@type": "Organization", name: "Wada 1933", url: address("/") },
  variableMeasured: ["sRGB hex", "CIELAB (D50)", "OKLCH"],
  measurementTechnique: lang === "ja" ? "原本の紙の写真を、各巻の横に写されたカラーチャートで補正" : "Photographs of the original paper, corrected with the color chart photographed beside each volume",
  distribution: [
    { "@type": "DataDownload", name: lang === "ja" ? "全データ" : "Everything", encodingFormat: "application/json", contentUrl: address("/data/wada.json") },
    { "@type": "DataDownload", name: lang === "ja" ? "配色" : "Combinations", encodingFormat: "text/csv", contentUrl: address("/data/combinations.csv") },
    { "@type": "DataDownload", name: lang === "ja" ? "色" : "Colors", encodingFormat: "text/csv", contentUrl: address("/data/colors.csv") },
    { "@type": "DataDownload", name: lang === "ja" ? "測定した紙片" : "Measured chips", encodingFormat: "text/csv", contentUrl: address("/data/measurements.csv") },
  ],
});

export const trail = (lang: Language, ...steps: [string, string][]): Thing => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Wada 1933", "/"] as [string, string], ...steps].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: address(translated(path, lang)) })),
});

export const listed = (lang: Language, name: string, items: { name: string; path: string }[]): Thing => ({
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, url: address(translated(item.path, lang)) })),
});

export const combinationThing = (c: Combination, lang: Language): Thing => ({
  "@type": "CreativeWork",
  "@id": address(translated(`/combinations/${c.id}`, lang)),
  name: titleOf(c, lang),
  alternateName: lang === "ja" ? (c.number ? [label(c), `配色事典 ${c.number}番`] : label(c)) : c.number ? [c.label, `Sanzo Wada color combination ${c.number}`] : c.label,
  inLanguage: lang,
  url: address(translated(`/combinations/${c.id}`, lang)),
  isPartOf: { "@id": BOOK },
  creator: { "@id": PAINTER },
  keywords: c.colors.map(k => `${lang === "ja" ? japanese(k) : k.english} ${k.hex}`),
  sameAs: c.scans.map(s => s.url),
});

export const colorThing = (c: Color, lang: Language): Thing => ({
  "@type": "DefinedTerm",
  "@id": address(translated(`/colors/${c.id}`, lang)),
  name: lang === "ja" ? japanese(c) : c.english,
  alternateName: lang === "ja" ? [...new Set([c.japanese, kana(c), c.reading, c.english])] : [c.japanese, c.reading],
  description: lang === "ja" ? `${full(c)}、${c.hex}。${shortMeaning(c)}` : `${c.hex}. ${c.japanese} (${c.reading}) says "${c.meaning}".`,
  termCode: c.hex,
  url: address(translated(`/colors/${c.id}`, lang)),
  inDefinedTermSet: address(translated("/colors", lang)),
});

export const listThing = (list: List, lang: Language, title = list.title): Thing => listed(lang, title, list.combinations.map(c => ({ name: titleOf(c, lang), path: `/combinations/${c.id}` })));
