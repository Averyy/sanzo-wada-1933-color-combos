<p align="center">
  <a href="https://www.wada1933.com"><img src="site/src/art/share.jpg" width="1200" alt="A robot hand holding a paper strip of mint, blue and yellow from Sanzo Wada's color combinations"></a>
</p>

# Sanzo Wada's 436 color combinations

**Every color combination from *Haishoku Sōkan* (配色總鑑, 1933-35), the book behind *A Dictionary of Color Combinations*, as open data and as a skill for AI agents.** The colors were measured from photographs of four original copies in Japan's National Diet Library, not copied from a modern reprint.

**[www.wada1933.com](https://www.wada1933.com)** | [Browse the combinations](https://www.wada1933.com/combinations) | [All colors](https://www.wada1933.com/colors) | [For AI agents](https://www.wada1933.com/agents) | [About the book](https://www.wada1933.com/about)

- **436 color combinations:** 121 of two colors, 120 of three, 121 of four, 72 monthly schemes of three to seven colors and 2 composition plates
- **171 named colors** with hex, Lab and OKLCH values and their names in English and Japanese
- **2,719 measured chips,** each with its place in the scans
- **JSON and CSV,** ready for design tools, code and agents

## Give your AI agent an eye for color

Install the skill in Claude Code, Codex, Cursor and other coding agents:

```sh
npx skills add Averyy/sanzo-wada-1933-color-combos
```

Then ask for a design, or for example:

- What goes with our brand color #0E7C66?
- Pick three calm combinations for a tea shop.
- Give me number 148 from A Dictionary of Color Combinations as CSS.

The skill finds a combination for a brand color, a mood, a month or a color family, and checks which of its colors are readable as text. It works offline and needs only Node. In any other chat, paste [www.wada1933.com/llms.txt](https://www.wada1933.com/llms.txt).

## Use the color data

Everything is in [`dataset/wada.json`](dataset/wada.json). The CSV files hold the same data as tables.

| File | One row per |
| --- | --- |
| `dataset/colors.csv` | named color, with its value in each copy |
| `dataset/combinations.csv` | combination |
| `dataset/swatches.csv` | color in a combination |
| `dataset/measurements.csv` | measured chip, with scan levels, scan position and calibrated color |

A color, shortened:

```json
{
  "id": "vanderpoels-blue", "english": "Vanderpoel's Blue",
  "kana": "はなだいろ", "kanji": "縹色", "kanji_modern": "縹色", "romaji": "hanada-iro",
  "meaning": "hanada, an old indigo blue", "family": "blue",
  "hex": "#2C5674", "lab": [34.5, -7.6, -22.2], "oklch": [0.4359, 0.0692, 242.0], "in_srgb": true,
  "copies": {"a-boxed": {"hex": "#2C5673", "delta_e": 0.4, "chips": 10}},
  "differs_in": [], "used_in": ["two-color-5", "two-color-77", "three-color-31"]
}
```

A combination, shortened:

```json
{
  "id": "two-color-5", "type": "two-color", "number": 5, "modern_number": 5, "editions": ["first", "boxed"],
  "colors": [
    {"position": "left", "color": "cossack-green", "english": "Cossack Green", "hex": "#4F7A4C"},
    {"position": "right", "color": "vanderpoels-blue", "english": "Vanderpoel's Blue", "hex": "#2C5674"}
  ],
  "scans": {"a-first": {"page": "https://dl.ndl.go.jp/pid/1191854/1/3"}}
}
```

Which value to use:

1. `hex` or `lab` is the best estimate over all copies. Use this one for design.
2. `measured` inside a combination is the chip on that page in one copy.
3. `copies` inside a color is that color's typical value in one copy. When the paint clearly differs there, the copy is listed in `differs_in`.

Good to know:

- `lab` is CIELAB D50 and works as written in CSS: `lab(34.5 -7.6 -22.2)`.
- One color, Yellow Orange, lies just outside sRGB. Its `in_srgb` is `false` and its `hex` is the closest match.
- Three English names are each used for two different colors: Eugenia Red, Grayish Lavender and Pale King's Blue. Refer to colors by `id`.
- `share` on a monthly scheme is the part of the strip that color takes up.
- `meaning` is what the Japanese name says, and `meaning_note` explains it where that helps. The sources are in `data/meanings.json`.
- `family` puts each color into one of thirteen groups, such as green or brown. The groups were made by eye and are only for searching.
- `printed_as` gives the label where it differs from the usual name, misprints included.
- `modern_number` is the number (1 to 348) in the modern *A Dictionary of Color Combinations*.
- Ids are `two-color-1` to `two-color-120`, `three-color-1` to `three-color-120`, `four-color-1` to `four-color-120`, `card-1` to `card-72`, `plate-1` and `plate-2`. `two-color-42-first` and `four-color-49-first` are the first edition's versions of the two combinations that changed.

## On the website

Every page of [www.wada1933.com](https://www.wada1933.com) is also Markdown, every color and combination is also JSON, and `/llms.txt` is where an agent starts. `/near/0E7C66.md` answers what goes with a brand color, for any six digits. The skill can be installed from there as well, with `npx skills add www.wada1933.com`.

The pages also exist in Japanese under [`/ja`](https://www.wada1933.com/ja). Their words are in `site/src/words/ja.ts`, `site/src/text/ja/` and `site/src/data/names.ja.json`. After changing a Japanese heading, run `site/fonts/make.py <folder with the TTF files> --japanese-pages`, so the heading font has every character. Data, Markdown and the skill are in English only.

## How far to trust a color

- A single chip is typically within 2 ΔE (CIEDE2000) of the value given for its name, and nine in ten are within 4.1.
- Colors left out of the calibration and then measured in two copies differ by 2.7 at the median.
- Forty chips in another library's copy of the first edition agree to 2.6 at the median, once the stronger lighting of those pictures is allowed for.
- Expect an error of about 3 ΔE for most colors, and more for the strongest greens and reds, which the scans could not fully record. This is an estimate, based on the comparisons in `docs/method.md`.
- These are the colors of the paper today. Fading and yellowing since 1933-35 are not undone.

[`docs/method.md`](docs/method.md) explains the measurement and its checks. [`docs/editions.md`](docs/editions.md) describes the copies, their differences and the printing errors.

## Browse

```sh
uv run wada viewer
uv run wada serve
```

The first command writes `viewer/`. The second serves it at `http://localhost:8420`. To open it from another device, add `--host` with this computer's address. `viewer/index.html` also opens directly from disk.

## The website

`site/` is www.wada1933.com, made with Astro. It takes everything from `dataset/` and `plugin/`, so a corrected color appears on every page after the next build.

```sh
uv run wada paper        # photographs of the original pages, into site/public/paper/
cd site
npm install
npm run dev
npm test                 # after npm run build
```

It runs on Vercel. The project's Root Directory is `site`, with files outside that folder included, because the pages are made from `dataset/` and `plugin/`. Vercel Web Analytics is loaded by `site/src/layouts/Page.astro` and has to be turned on in the project. The largest pictures exist as AVIF with a WebP copy for older browsers.

Browsers keep everything under `/_astro/` and `/paper/` for a year. Both get a new name when their content changes. Pages, Markdown and data keep their names, so they are checked on every visit.

## Rebuild

```sh
uv run wada fetch        # download missing scans (1,208 frames, slow on purpose)
uv run wada references   # reference colors from the published spectra
uv run wada measure      # read charts and chips, solve the calibration, about 7 minutes
uv run wada check        # test the calibration, about 1 minute
uv run wada write        # write dataset/ and the skill's tables
uv run pytest
```

| Folder | Contents |
| --- | --- |
| `data/` | readings made by hand (names, labels, page index, damaged chips), the meanings and families of the names, chart references and stored measurements |
| `site/` | the website |
| `plugin/` | the skill for AI agents, packed as a plugin for Claude, ChatGPT, Codex and Antigravity |
| `tools/pack/` | makes the packages for the plugin directories: `node tools/pack/pack.mjs <folder>` |
| `sources/` | library records, scans and published spectra |
| `src/wada/` | the code |
