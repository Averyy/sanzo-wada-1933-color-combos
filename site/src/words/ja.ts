import type { Color, Combination, List } from "../lib/book";
import { TOTAL, onBlack, onWhite } from "../lib/book";
import { english, full, label, name, printed, shortMeaning, spellings } from "../lib/japanese";
import names from "../data/names.ja.json";
import { BLACK, WHITE, ratio } from "../../../plugin/skills/sanzo-wada-colors/scripts/wada.mjs";
import type { Words } from "../lib/language";

type Paint = { name: string; hex: string };

const BOOK = "和田三造『配色総鑑』";
const PAINTS: Record<string, string> = { White: "白", Black: "黒" };
const paint = (p: Paint) => `${PAINTS[p.name] ?? english(p)}（${p.hex}）`;

const FAMILY: Record<string, string> = {
  red: "赤", pink: "ピンク", orange: "オレンジ", yellow: "黄", brown: "茶", olive: "オリーブ", green: "緑", teal: "青緑", blue: "青", purple: "紫", black: "黒", gray: "グレー", white: "白",
};

const MOOD: Record<string, { name: string; most: string }> = {
  calm: { name: "落ち着いた", most: "落ち着いた印象の" },
  bold: { name: "大胆な", most: "大胆な印象の" },
  light: { name: "明るい", most: "明るい" },
  dark: { name: "暗い", most: "暗い" },
  warm: { name: "暖かい", most: "暖かい印象の" },
  cool: { name: "涼しげな", most: "涼しげな印象の" },
  earthy: { name: "アースカラー", most: "土や草木を思わせる" },
  playful: { name: "楽しげな", most: "楽しげな印象の" },
};

const EDITION: Record<string, string> = {
  "First edition, 1933-34": "初版（1933〜34年）",
  "Boxed edition, 1934-35": "箱入り版（1934〜35年）",
  "Monthly series, 1934-35": "月別配色カード（1934〜35年）",
  "Monthly series, reprint": "月別配色カード 再版",
};

const join = (words: string[]) => (words.length === 2 ? words.join("と") : words.join("、"));

function list(l: List) {
  const count = l.combinations.length;
  if (l.kind === "color") {
    const color = FAMILY[l.id];
    return { name: color, title: `${color}の配色`, summary: `『配色総鑑』の${color}系の色を使った、${count}通りの配色です。${color}系の割合が大きい順に並べています。`, count: String(count) };
  }
  if (l.kind === "mood") {
    const mood = MOOD[l.id];
    return { name: mood.name, title: l.id === "earthy" ? "アースカラーの配色" : `${mood.name}配色`, summary: `『配色総鑑』のなかで、とくに${mood.most}配色を${count}通り集めました。測色値から計算し、その傾向が強い順に並べています。`, count: String(count) };
  }
  if (l.kind === "month") {
    const month = `${l.combinations[0].month}月`;
    return { name: month, title: `${month}の配色`, summary: `和田三造が月別配色カード（1934〜35年）で${month}のために作った6通りの配色です。1色目が広い面、残りの色がその下に入る細い帯です。`, count: String(count) };
  }
  const colors = l.combinations[0].colors.length;
  return { name: `${colors}色配色`, title: `${colors}色配色`, summary: `『配色総鑑』の${colors}色配色、全${count}通りを原本の順に掲載しています。`, count: String(count) };
}

export const ja: Words = {
  locale: "ja_JP",
  skip: "本文へ移動",
  share: "和田三造の436の配色。ロボットの手が3色の帯を持ち、同じ3色をまとっている。",
  copy: "コピー",
  copyThis: name => `${name}をコピー`,
  copyColors: label => `${label}の色をコピー`,

  header: { mark: "配色總鑑、Wada 1933、ホーム", main: "メイン", home: "ホーム", combinations: "配色", colors: "色", about: "本について", agents: "AIエージェント", language: "言語" },
  footer: { more: "その他", method: "測色の方法" },

  color: name,
  label,
  names: c => c.colors.map(name).join("、"),
  family: id => FAMILY[id],
  mood: id => MOOD[id].name,
  search: c => `${spellings(c)} ${c.english}`,
  list,
  kinds: { color: "色から探す", mood: "印象から探す", month: "月から探す", size: "色数から探す" },
  editions: [
    { alt: "全6冊の第1冊。藍色の布表紙に金色の筆文字で書名が入り、図書館のラベルが2枚貼られている", title: "初版 1933〜34年", text: "全6冊" },
    { alt: "全12箱の第1箱。黄土色の紙に花と果物が白い線で描かれている", title: "箱入り版 1934〜35年", text: "綴じていないカードを収めた全12箱" },
    { alt: "1月のカード。鳩目の付いた長いラベンダー色の帯に、黄、ローズ、灰、紫、茶の細い帯が入る", title: "月別配色カード 1934〜35年", text: "各月6枚" },
  ],

  home: {
    title: "和田三造『配色総鑑』の全436配色｜原本から測ったカラーコード",
    description: `『配色事典』のもとになった和田三造『配色総鑑』（1933〜35年）の${TOTAL.combinations}の配色を全収録。原本の紙から測ったカラーコードを、デザインにもAIエージェントにも使えます。`,
    lead: "1933〜35年の原本の紙から測った色",
    paste: ["インストール不要。", "をチャットに貼り付けるだけです。"],
    shop: "配色の使用例",
    counter: "木のカウンターに並ぶ3つの茶缶。どの缶も、下に示した配色の色だけで刷られている",
    teas: [["煎茶", "Sencha"], ["ほうじ茶", "Hojicha"], ["玄米茶", "Genmaicha"]],
    behind: "『配色事典』のもとになった本",
    about: "本について",
    request: "次のページを読んで、デザインに使う色を選んでください。https://www.wada1933.com/llms.txt",
    requestName: "依頼文",
  },

  about: {
    trail: "本について",
    lead: ["『配色事典』の", "もとになった本"],
    number: ["", "の135を、お手元の本の番号に置き換えてください。"],
    pages: "原本のページを見る",
    pagesShort: "原本を見る",
    method: "測色の方法",
    spread: "4色配色59番から62番を開いた初版。黄ばんだページの印刷された枠に、彩色した紙片が貼られている",
  },

  combinations: {
    trail: "配色",
    title: `和田三造の全${TOTAL.combinations}配色一覧｜カラーコード付き配色パターン`,
    description: `和田三造『配色総鑑』（1933〜35年）の全${TOTAL.combinations}配色を、色、印象、月、『配色事典』の番号から探せます。どの配色パターンにも、原本の紙から測ったカラーコードが付いています。`,
    heading: `和田三造の${TOTAL.combinations}の配色`,
    filter: "絞り込み",
    yours: "色を検索",
    placeholder: "色名、番号、HEX値",
    choose: "色を選択：",
    all: "全色",
    shapes: "色数",
    shape: { "two-color": "2色配色", "three-color": "3色配色", "four-color": "4色配色", card: "月別" },
    text: "文字に使える",
    each: count => `各${count}`,
    found: "配色の一覧",
    reset: `${TOTAL.combinations}の配色をすべて表示`,
    more: "そのほかの探し方",
    listTitle: l => `${list(l).title} ${l.combinations.length}通り｜${BOOK}の配色パターン`,
    listDescription: l => `${list(l).summary}原本から測ったカラーコード付きです。`,
  },

  combination: {
    title: c =>
      c.month || c.type === "plate"
        ? `${label(c)}｜${BOOK}${c.month ? "月別配色カード" : "初版"}`
        : `${join(c.colors.map(name))}の配色｜和田三造${c.number ? `『配色事典』${c.number}番` : `『配色総鑑』${label(c)}`}`,
    description: c => {
      const place = c.number ? `${label(c)}で、『配色事典』では${c.number}番` : `${label(c)}`;
      return `${c.colors.map(k => `${name(k)} ${k.hex}`).join("、")}による${c.type === "plate" ? "多色配合" : `${c.colors.length}色の配色`}。${BOOK}（1933〜35年）の${place}です。カラーコードは原本の紙から測りました。`;
    },
    source: c => {
      if (c.month) return [`${BOOK}月別配色カード（1934〜35年）より`];
      if (c.type === "plate") return [`${BOOK}初版（1933〜34年）より`];
      return [`${BOOK}（1933〜35年）の${label(c)}。`, c.number ? `『配色事典』では${c.number}番です。` : "現行の『配色事典』には収録されていません。"];
    },
    copyHex: ["HEXをコピー", "HEXをコピー"],
    copyCss: ["CSSをコピー", "CSSをコピー"],
    colors: "使われている色",
    share: ["帯の", ""],
    alt: c => `原本の${label(c)}：${c.colors.map(name).join("、")}`,
    original: "国立国会図書館で公開されている原本のページ",
    edition: name => EDITION[name],
    contrast: "文字のコントラスト",
    on: (text, ground) => `${ground}に${text}`,
    related: "2色以上が共通する配色",
  },

  contrast: {
    paint: p => PAINTS[p.name] ?? english(p),
    own: count => (count === 1 ? "通常の文字に必要な4.5:1を満たす組み合わせです。" : `次の${count}組は、通常の文字に必要な4.5:1を満たします。`),
    more: (count, used) => `本書の${used.map(paint).join("か")}を加えると、さらに${count}組が使えます。`,
    two: (value, large) => `2色のコントラスト比は${ratio(value)}です。${large ? "重ねて使えるのは大きな文字とアイコンだけです。" : "差が小さく、文字やアイコンを重ねるのには向きません。"}通常の文字には4.5:1が必要です。`,
    strongest: (a, b, value) => `通常の文字に必要な4.5:1を満たす組み合わせはありません。最も差が大きい${name(a)}と${name(b)}（${ratio(value)}）も、使えるのは大きな文字とアイコンだけです。`,
    none: "通常の文字に必要な4.5:1も、大きな文字とアイコンに必要な3:1も、満たす組み合わせはありません。",
    use: used => `通常の文字には、本書の${used.map(paint).join("か")}を使ってください。`,
    neither: paints => `本書の${paints.map(paint).join("と")}を重ねても4.5:1には届きません。`,
  },

  colors: {
    trail: "色",
    title: `和田三造の${TOTAL.colors}色｜和色の名前とカラーコード一覧`,
    description: `和田三造『配色総鑑』（1933〜35年）の${TOTAL.colors}色を、読み方と由来、カラーコード付きで紹介する色見本です。色の値は『配色事典』のもとになった原本の紙から測りました。`,
    set: "『配色総鑑』の色",
    heading: "色の一覧",
    jump: "色の系統へ移動",
  },

  colorPage: {
    title: c => `${full(c)}のカラーコード ${c.hex}｜和田三造の色見本`,
    description: (c, count) => `${full(c)}のカラーコードは${c.hex}、英名は${c.english}です。${shortMeaning(c)}${BOOK}から、この色を使った${count}通りの配色を紹介します。`,
    lines: c => [c.id === "olive" && "箱入り版では茶色、初版では緑色です。", (names as Record<string, { text: string | null }>)[c.id].text, printed(c)].filter(Boolean).join(""),
    twin: c => [`英名の「${c.english}」は、本書で2つの色に使われています。もう1つは`, "です。"],
    values: c => [
      { name: "HEX", detail: "", value: c.hex, copy: true },
      { name: "OKLCH", detail: "", value: c.oklch },
      { name: "Lab（D50）", detail: "", value: c.lab50.join(" ") },
      { name: "白とのコントラスト", detail: WHITE, value: ratio(onWhite(c.hex)) },
      { name: "黒とのコントラスト", detail: BLACK, value: ratio(onBlack(c.hex)) },
    ],
    used: (c, count) => `${name(c)}を使った配色 ${count}通り`,
    closest: c => `${name(c)}に近い色`,
    closer: "ΔEの値が小さいほど、近い色です。",
  },
};
