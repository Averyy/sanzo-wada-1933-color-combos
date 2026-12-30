export const typeset = (text: string) =>
  text
    .replace(/(\p{L})'/gu, "$1’")
    .replace(/\b(1\d{3})-(?=\d{2}\b)/g, "$1–")
    .replace(/(\d)-(?=\d)/g, "$1-\u2060")
    .replace(/(\d)–(?=\d)/g, "$1–\u2060")
    .replace(/(\d)〜(?=\d)/g, "$1〜\u2060");
