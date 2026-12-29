# How the colors were measured

Differences are given in ΔE (CIEDE2000). 1 is about the smallest difference the eye can see.

## The scans need correcting

The library's JPEGs have no color profile, and the two photography sessions differ a lot. The white patch of the chart reads L* 97 to 99 in the 2011 scans and 85 to 89 in those of 2010, and should be 96. The library did photograph a color chart with every volume, 35 in all, so each copy can be corrected from its own chart.

## The chart

It is a Kodak Q-13: a gray scale of 20 steps and a strip of printed color patches. The library cut it up and remounted it, so the maker's label is missing and the identification rests on the layout. That layout, including a dark purple "3/Color" patch and 25 % tints, is that of the later edition printed in standard web-offset (SWOP) inks.

**Gray steps.** Kodak specifies densities from 0.05 to 1.95 in steps of 0.10. Two real specimens, one from 1989 and one from 2000, have been measured with a spectrophotometer (Robin Myers, Chromaxion spectral library, files in `sources/chromaxion`). They depart from the specification in the same smooth way: up to 0.013 denser in the middle, up to 0.04 lighter at the dark end, and slightly warm (b* about 1.5 in the light steps, 0.4 in the dark). Their average smooth departure is applied. Their step-by-step irregularities are not, because the two specimens do not share them. Using the plain specification instead moves the final colors by 0.8 at the median.

**Color patches.** The reference is the SWOP ink standard, scaled to the white of each chart. Printing varies, so the patches count less than the grays, each with a tolerance of 4 to 8 ΔE.

## Reading the chips

1. The printed frame around each group of chips is located in the scan. The chips have fixed places inside it. The strips of the monthly cards are found by their edges.
2. About the inner 70 % of the width and height is read, typically 113,000 pixels per chip in the A series and 69,000 in the B series. Dust, stains and hairs are left out.
3. In 197 chips, mostly light yellows, oranges and pinks of the 2011 sets, the red channel is burnt out at 255 in part of the area. The visible part of the paper grain shows how far beyond 255 the average lies. The method was tested on 105 real chips that were burnt out artificially. With up to 80 % of the pixels lost, the level comes back to within 0.3 of a step at the median and 0.9 in 95 % of the cases. Beyond that it is unreliable. The 27 chips in that range count half.
4. Every page of all four copies was checked by eye with the measured color drawn over the chip.

## Correcting them

1. **Tone.** The gray steps give one curve per channel for each copy, pooled over the charts of that copy.
2. **Light.** Each cased card is corrected by the gray board visible around it. In the first edition, the four positions on a spread are up to 5 % brighter or darker than the average, and in the reprint the volumes up to 8 %. Both follow from colors that repeat. The boxed cards need nothing.
3. **Color.** One 3 × 3 matrix per camera, plus a small curve adjustment and exposure for each copy, are solved together. They have to bring the chart's patches to their reference and, at the same time, make the 171 color names agree wherever they recur between copies. The matrices keep grays gray.

## One value per name

Chips of one name are combined within each copy first, then over the copies. Both steps use a robust average that ignores outliers: chips more than 5 ΔE and copies more than 10 ΔE away have no influence. These widths were chosen by predicting left-out chips and copies. The narrower limit of 5 for copies did worse (2.72 against 2.55 on average) and left several colors unstable.

The values are CIELAB, D50, relative to a perfect white diffuser.

## Checks

| Check | As published | After correction |
| --- | --- | --- |
| Gray steps against the reference, boxed / first / cased / reprint | 2.7 / 5.4 / 3.6 / 5.7 | 0.9 / 0.5 / 1.6 / 0.5 |
| Color patches against the standard, same order | 4.4 / 6.7 / 4.2 / 5.6 | 3.7 / 3.3 / 3.7 / 3.3 |

- **Colors left out of the solution.** The names were split into five groups, and each group was predicted without its help. The same name in two copies then differs by 2.7 at the median and 5.3 at the 90th percentile (793 comparisons). With the tone curves alone it is 3.6 and 6.9.
- **A copy in another library.** Ten pages of the Huntington Library's first edition were photographed with a different, certified color target. Forty chips measured through that target differ from this data by 4.7 (first edition) and 5.1 (boxed) at the median. Most of that is lighting: the pages were lit more strongly than the target below them, and their white chip is burnt out. With one light factor per page the differences are 2.6 and 3.4. The target is no more exact than that, since its own patches miss by 2.8 when they are left out of its solution. Adding these chips to the calibration moves the colors by only 0.1 and predicts unseen pages no better, so they serve as a check only. The pages are at `https://hdl.huntington.org/digital/iiif/p16003coll14/<page>/full/2097,/0/default.jpg` and belong in `sources/huntington/2097/<page>.jpg`. The server refuses connections for a while after each page.
- **The paper.** The paper of the boxed copy and of the first edition reads 14 apart in L* as published. After correction the hue agrees (a* 3.5 and 3.6, b* 17 and 15) and L* is 4 apart. The Huntington paper, seen through its own target, is similar and a little yellower (a* 1 to 4, b* 19 to 23).
- **Ridgway's book.** 138 colors share a name with a plate in Ridgway (1912), measured by the same spectral library. At the median, Wada's paints are 5.8 away, 1.9 lighter and 2.6 yellower. None of this was used in the values.
- **Repeatability.** Measuring everything again from scratch gives identical levels for all 2,522 chips without burnt-out pixels.

`uv run wada check` repeats the chart, left-out, Huntington and Ridgway checks.

## What stays uncertain

- The strongest cyan and green of the chart, and yellow with the 2010 camera, lie outside what the scans can store. The chart's green is still 9 off in the 2011 sets, and its red 5 to 9 in all four. Very strong greens and reds in the book may be off by a similar amount.
- Reds and pinks may sit about 6° too far towards blue in hue. The chart's red patches say so (6 to 12°), and so does the Huntington copy (6°), but Ridgway's plates do not (1°). Fitting the chart's reds more tightly moves some reds by up to 3 ΔE and makes the match with Ridgway worse, so this was left as it is.
- The two cameras see some paints differently, and paint batches vary between copies. These cannot be told apart, so a few colors disagree by more than the measuring error. `differs_in` lists them.
- The charts of the cased copy scatter more in the darkest steps. Giving each volume's own chart half the weight was tried and does not improve the agreement with the other copies (2.63 against 2.62), so its readings are pooled like the others.
- The original colors of 1933-35 are unknown. Nothing is corrected for fading or yellowed paper.
