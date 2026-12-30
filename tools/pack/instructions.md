---
name: sanzo-wada-colors
description: Picks color combinations from Sanzo Wada's Haishoku Sokan (1933-35), the book behind A Dictionary of Color Combinations. It holds 436 combinations of 2 to 8 colors and 171 named colors, measured from the original paper. Use it when the user asks for a color palette or color scheme, asks what goes with a brand color, wants colors for a mood, a season or a month, says the colors of a design look generic, or mentions Sanzo Wada, Haishoku Sokan or a combination by its number. Not for editing photos or for color theory in general.
---

# Colors from Sanzo Wada's book

From 1933 to 1935 the painter Sanzo Wada edited *Haishoku Sōkan* (配色總鑑), hundreds of color combinations in chips of painted paper. The values here were measured from four original copies.

Every combination is a finished decision by a painter. Take one of them whole instead of inventing a palette.

## The lists

Everything is in four lists beside this file. Search them for the row you need instead of reading them from top to bottom.

- `references/nearest.md`: the book's closest paints for any hex value.
- `references/colors.md`: the 171 colors, each with the ids of the combinations it is in.
- `references/combinations.md`: the 436 combinations, each with its colors, moods and readable pairs.
- `references/moods.md`: the combinations that are strongest in each mood.

## Find one

First see what is already fixed: a brand color, the season, the mood, the number of colors. Take it from the project if you can. Ask only when nothing tells you.

- **A brand color:** find its row in `nearest.md`, which explains the key. Compare the brand color with the hex values in that row and take the paint that is really closest. Its row in `colors.md` lists its combinations. If there is a mood as well, take those that name the mood in `combinations.md`.
- **A mood:** calm, bold, light, dark, warm, cool, earthy or playful, in `moods.md`. Put other words into these first: premium can be dark or calm, fresh is light and cool, autumn is warm and earthy. For two moods take ids that are in both lists. Don't always take the first one.
- **A month:** the 72 cards in `combinations.md` name their month, six for each.
- **A number:** "combination 148" is the number in the modern *A Dictionary of Color Combinations*, the second column of `combinations.md`.
- **A color by name:** its row in `colors.md`.

Look at several rows, picture each one filling the screen, and take the one that fits what the product says. If the user wants a say, offer two or three that are really different, each with its colors and one sentence.

## Use it

- **Keep it whole.** Use its exact values, and don't add colors from another combination. If you need more colors, for a chart for example, take a combination that has more: the monthly cards go up to seven.
- **Let one color lead.** On the 72 monthly cards the main color fills 55 to 78 % of the strip, and every other color 7 to 16 %. So give the leading color a real field: the whole page, a full section, a cover. Small colored buttons on a white page waste the combination.
- **Check every text.** Normal text needs a contrast of 4.5:1, large text and icons 3:1. `combinations.md` lists the readable pairs. White #F8F3E8 and Black #2C2726 come from the same book and may be added to any combination.
- **A brand color stays exactly as it is.** It takes the place of the closest paint, and its partners come from the book. The listed contrasts of that paint are then only a guide, so work out the brand color's own. If `nearest.md` says "same family" or "not close", tell the user that the book has nothing really near their color.
- **In a chart, keep neighbors apart.** Two colors of a combination can be equally dark, and then look the same to a color-blind reader. Put a much lighter or darker one between them, or a thin line, and write the names or values on the chart.
- **Let the colors meet.** They were made as flat pieces of paper laid edge to edge. A gradient between two of them makes colors nobody chose.
- **Make in-between tones from the set.** For a border, a hover state or a softer surface, mix two of its colors.
- **Say what you used,** in one line with its link: "Four-color 2 from Sanzo Wada's *Haishoku Sōkan*, https://www.wada1933.com/combinations/four-color-2". Every id makes such a link.

## Good to know

- 88 combinations here are not in the modern book, among them the monthly cards.
- Three English names stand for two colors each: Eugenia Red, Grayish Lavender and Pale King's Blue. Use the ids.
- The values are the paper as it looks today, about ninety years old. Don't call them the original colors of 1933-35. Expect an error of about 3 ΔE, and more in the strongest reds and greens.
- For questions about the book, its editions or how it was measured, read `references/the-book.md`.
