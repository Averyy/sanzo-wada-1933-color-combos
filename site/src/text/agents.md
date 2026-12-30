---
heading: Give your agent an eye for color
lead: Start with a brand color, a month or a mood. Your agent finds a combination in Sanzo Wada’s book and checks the contrast for text.
title: "Sanzo Wada's color combinations for AI agents: skill, llms.txt and data"
description: "Give your AI agent 436 color combinations from Sanzo Wada's Haishoku Sōkan. One line installs the skill in Claude Code, Codex, Cursor and others. Or paste www.wada1933.com/llms.txt into any chat."
---

## In a coding agent

```sh
npx skills add www.wada1933.com
```

Install the skill in Claude Code, Codex, Cursor and other coding agents. It includes the colors and works offline.

## In the Claude app

Download [sanzo-wada-colors.zip](/sanzo-wada-colors.zip). Open [Plugins](https://claude.ai/plugins) in Claude, choose Add, then Upload plugin and select the file.

## In any other chat

Nothing to install. Paste this into the chat.

```text
Pick colors for my design from
https://www.wada1933.com/llms.txt
```

For a brand color, paste this instead. Replace 0E7C66 with your six hex digits.

```text
Pick colors for my design from
https://www.wada1933.com/near/0E7C66.md
```

## Then ask

- What goes with our brand color #0E7C66?
- Pick three calm combinations for a tea shop.
- Make this landing page feel like July.
- Use paperback no. 135 for these slides.

## What it does

The agent starts with your brand color, mood, month or number of colors. It finds the closest paint to your brand color and keeps your exact value in its place.

It keeps the other colors together, lets one lead and checks every pair for text contrast. It can add the book’s White or Black for text.

It names the combination and links to the original page.

## For developers

Add .md to any page address for Markdown. Add .json to a color or combination address for JSON.

Find combinations for a brand color\
`/near/0E7C66.json`

Use it in one combination\
`/near/0E7C66/four-color-2.json`

| | |
| --- | --- |
| [llms.txt](/llms.txt) | Where an agent starts |
| [combinations.csv](/data/combinations.csv) | All 436 combinations, one per row |
| [colors.csv](/data/colors.csv) | All 171 colors |
| [wada.json](/data/wada.json) | The full dataset with every copy and scan |
| [measurements.csv](/data/measurements.csv) | All 2,719 measured chips |
