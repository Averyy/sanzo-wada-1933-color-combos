const en = {
  copy: "Copy",
  copied: "Copied",
  again: "Press again",
  failed: "Copying failed",
  copyThis: (text: string) => `Copy ${text}`,
  copyDone: (text: string) => `Copied ${text}`,
  copyColors: (label: string) => `Copy the colors of ${label}`,
  unfinished: "A hex value has three or six digits, such as #0E7C66.",
  nothing: "Nothing in the book has all of that.",
  results: (count: number) => `${count} ${count === 1 ? "combination" : "combinations"}.`,
  paint: (name: string, hex: string) => `${name}, ${hex}`,
  closest: (count: string, paint: string) => `${count} The closest paint is ${paint}.`,
};

const ja: typeof en = {
  copy: "コピー",
  copied: "コピー済み",
  again: "もう一度",
  failed: "コピーできませんでした",
  copyThis: text => `${text}をコピー`,
  copyDone: text => `${text}をコピーしました`,
  copyColors: label => `${label}の色をコピー`,
  unfinished: "HEX値は#0E7C66のように3桁か6桁で入力してください。",
  nothing: "条件に合う配色は見つかりませんでした。",
  results: count => `${count}通りの配色が見つかりました。`,
  paint: (name, hex) => `${name}（${hex}）`,
  closest: (count, paint) => `${count}最も近い色は${paint}です。`,
};

export const words = document.documentElement.lang === "ja" ? ja : en;
