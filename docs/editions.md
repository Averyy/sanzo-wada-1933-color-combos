# Copies, editions and printing errors

## The four copies

| Id | What it is | Date | Shelf mark | Contents |
| --- | --- | --- | --- | --- |
| `a-boxed` | A series, twelve parts in a slipcase | 1934-35 | 757.4-W19h | two-, three- and four-color 1-120 each, 30 per part |
| `a-first` | A series, first edition, six Japanese-bound albums | 1933-34 | 215-190 | two- and three-color 1-120, four-color 1-108, two plates |
| `b-cased` | B series, twelve parts in a folding case | 1934-35 | 757.4-W19h | 72 monthly cards, 331 strips |
| `b-reprint` | B series, second printing, bound in five volumes | 1935 | 215-190 | cards 1-12 and 25-72, 261 strips |

The shelf marks are those of the National Diet Library. It photographed the two 215-190 sets in 2010 and the two 757.4-W19h sets in 2011. All 1,603 frames of its 46 digitised volumes were downloaded, and every page of these four copies was checked by eye.

Each part of the B series covers one month and holds six cards. The wrappers say so: 第二輯 (二月の配色) and so on.

Missing from the reprint: parts 3 and 4 (cards 13 to 24), card 11, which is torn out, and the third accent strip of card 26.

Other volumes that were seen but not measured:

- 1903674, the printed commentary (附說, 1935)
- 1911912, an introductory booklet (配色總鑑概説と其活用, 1934), text only
- ten parts of another A set, numbered between 1145831 and 1145853, photographed in gray

The Huntington Library holds a third copy of the first edition. Ten of its pages were used as an outside check (see `method.md`).

## What changed between the editions of the A series

| | First edition | Boxed edition |
| --- | --- | --- |
| Two-color 42 | Violet, Yellow Ocher | Violet, Orange Yellow |
| Four-color 49 | Dull Violet Black, Lemon Yellow, Violet Blue, Light Green Yellow | Madder Brown, Dull Violet Black, Deep Grayish Olive, Vanderpoel's Blue |
| Four-color 109-120 | absent | added |
| Two composition plates | present | absent |

Four-color combinations are listed top, left, right, bottom.

The modern *A Dictionary of Color Combinations* follows the first edition: 1-120 are the two-color, 121-240 the three-color and 241-348 the four-color combinations. All 348 were compared with a public listing of that book after the reading was finished, and all 348 agree. That listing was only used for this comparison. The boxed versions of two-color 42 and four-color 49, four-color 109-120 and the two plates are not in it. Its second volume reprints the 72 monthly schemes and adds 161 color examples from another book, a portfolio of product designs by Wada and other designers (五百選新作図案集, 1937). Those 161 are not part of *Haishoku Sōkan* and are not in this dataset. They explain the total of 581 combinations that is sometimes quoted: 348 + 72 + 161.

The labels of the B reprint were compared with the cased copy strip by strip. All 261 are the same.

## Names

The spelling in `english` is corrected where the book has an obvious misprint. The printed form stays in `printed_as`. The most frequent ones:

| Printed | Meant |
| --- | --- |
| Law Sienna | Raw Sienna |
| Antwarp Blue | Antwerp Blue |
| Light Claucous Blue | Light Glaucous Blue |
| Vistoris Lake | Victoria Lake |
| Vandar Poel's Blue, Vander Poel's Blue | Vanderpoel's Blue |
| Rosolanc Purple | Rosolane Purple |
| Pale Kings Blue | Pale King's Blue |
| Cerulian Blue | Cerulean Blue |
| Dasky Madder Violet | Dusky Madder Violet |
| Fresh Color | Flesh Color |

One Japanese name is misprinted most of the time. Ochraceous Salmon is ふきいろ, butterbur, written 欵冬色. The boxed edition has it right only on two-color 32, the first edition only on three-color 1, and everywhere else they print 疑冬色, which means nothing. The monthly cards have it right.

Most English names come from Robert Ridgway's *Color Standards and Color Nomenclature* (1912): 138 of the 171 match a name in that book.

Four colors appear once or twice under another English name while the Japanese name and the paint are the same. They are treated as one color:

| Color | Also printed as | Where |
| --- | --- | --- |
| Yellow Ocher (やまぶきちや) | Orange Yellow | four-color 85 |
| Yellow Orange (かうじいろ) | Capucin Yellow | three-color 51 |
| Light Green Yellow (ひはいろ) | Light Green | four-color 51, and 49 of the first edition |
| Blue (あをいろ) | Blue Bird | three-color 23 and 34 of the first edition |

Four monthly cards print an English name that does not go with the Japanese one elsewhere in the book. The Japanese name was followed, and the paint supports it each time. The weakest case is card 55, which is 6 ΔE from Benzol Green and 9 to 10 from Green Blue:

| Card | Printed | Taken as |
| --- | --- | --- |
| 32, second accent | Tawny Olive | Khaki |
| 34, first accent | Light Green | Night Green |
| 55, main | Green Blue | Benzol Green |
| 59, second accent | Mars Brown | Mars Brown Tobacco |

In the first edition, four-color 41 labels its bottom chip 右 (right) and four-color 42 labels its right chip 下 (bottom).

The plates carry no names. Their colors were matched to the nearest paint in the same copy, within 0.4 to 1.9 ΔE.

## Paint that does not match its label

On these pages the chip is closer to another color in the same copy. The dataset keeps the printed name and adds `looks_like`.

| Page | Copy | Printed | Paint |
| --- | --- | --- | --- |
| Two-color 42, right | boxed | Orange Yellow | Yellow Ocher |
| Two-color 42, right | first | Yellow Ocher | Orange Yellow |
| Two-color 80, right | first | Light Mauve | Aconite Violet |
| Four-color 34, left | first | Light Mauve | Aconite Violet |
| Four-color 91, top | first | Light Mauve | Aconite Violet |
| Four-color 42, left | boxed | Maple | Orange Citrine |
| Card 14, first accent | cased | Carmine Red | Red |
| Card 26, second accent | reprint | Pyrite Yellow | Olive Ocher |

## One name, different paint

Sixteen colors have a copy whose paint is more than 5 ΔE from the common value: Aconite Violet, Benzol Green, Black, Carmine Red, Cobalt Green, Cotinga Purple, Dark Greenish Glaucous, Dusky Madder Violet, Green, Maple, Night Green, Olive, Olive Buff, Pyrite Yellow, Rosolane Purple and Slate Color. `differs_in` names the copy.

Three of them, Aconite Violet, Black and Olive, are also on the Huntington pages. There the paint matches the library's first edition (1.1 to 3.4 ΔE) and not the boxed copy (6.9 to 14.0), so these are differences between the editions.

Olive is the extreme case. The boxed copy is brown (#64573F) and the first edition green (#7B7D39), with seven matching chips in each. The boxed copy is given as the value because it was lit more evenly when photographed. Ridgway's own plate of Olive supports it: 2.2 ΔE away, against 18.8 for the first edition.

Nine purples are about 23 % less colorful in the first edition than in the boxed copy (p = 0.03). Fading and a difference between the two cameras would look the same here, so the cause is open. It is not the edition alone. On the Huntington pages, Dusky Madder Violet is as colorful as in the boxed copy (2.7 ΔE apart) and 9.2 ΔE from the library's first edition.

## Damaged chips

Eleven chips of the first edition carry a library seal, stamp, stain, rubbing or other paint. Eight were measured on their clean part. Three-color 59, right, and 84, left, were measured as they are. Four-color 101, top, is discolored and does not count towards its color. All eleven have a `note`.
