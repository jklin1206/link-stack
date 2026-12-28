# Layout and spacing

The one layout system for every web app. It decides spacing, alignment, page width and what changes on a narrow window. [`APPLE.md`](APPLE.md) decides behavior, and the client's look decides font, color and corners.

Three sources, in this order when they differ: this stack's own sizes, then IBM and Google for numbers, with Apple for how a screen is arranged. Read 2026-12-26.

| From | Taken |
| --- | --- |
| This stack | The spacing sizes up to 48 and where most of them go, control heights, row heights, page widths |
| IBM Carbon: [spacing](https://www.carbondesignsystem.com/building-blocks/foundations/spacing/overview), [2x Grid](https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/overview) | The sizes 40, 64 and 80. Divide a page by two. Parents set the space between children. Space steps at a breakpoint and never slides. Dense sections, but not a dense page |
| Google Material 3: [breakpoints](https://m3.material.io/foundations/layout/breakpoints/overview), [spacing](https://m3.material.io/foundations/layout/grids-spacing/spacing) | Window widths, the number of panes, page edges, the space between panes, line length |
| Apple HIG: [layout](https://developer.apple.com/design/human-interface-guidelines/layout) | Order by importance. Indent what is subordinate. Hide detail until it is needed. Lay out for the space available, not the device |

Two details come from elsewhere: touch targets of 44 on the web (Microsoft Fluent 2), and numbers that align right (Ant Design).

## Spacing

Use only **0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80**. In Tailwind, use the class with the same pixel value.

| Where | Space |
| --- | --- |
| Icon to its label | 4 in a badge, 6 in a button, 8 in a menu or list row |
| Label to its field, title to its description | 6 |
| Buttons in one group | 8 |
| Groups in a toolbar | 12 |
| One field to the next, one card to the next | 16 |
| Inside a card or panel | 16 |
| Inside a dialog | 24 |
| One group to the next | 24 |
| One page section to the next | 32 |
| Page edge | 16 below 600 px, 24 from there |
| One pane to the next | 24 |
| Sides of a table cell | 12. 32 between a column of right-aligned numbers and the left-aligned column after it |

| Height | Mouse | Touch |
| --- | --- | --- |
| Button, field, select | 32, or 28 in a toolbar full of them | 44 |
| Table or list row with one line | 40 | 44 or more |

Touch heights apply below 600 px and under `(pointer: coarse)` only. On a desktop they waste the screen.

- **Near means related.** The space around a group is always larger than the space inside it. When two sizes fit, that decides.
- **Same kind, same space.** Every row, card and field of one kind has the same space.
- **Parents set the space**, with `gap`. A component has no outer margin.
- **Space before lines.** Add a divider or a box only when space does not show the group.
- An optical fix, such as an icon that looks off center, moves one step on the scale.

## Alignment

- The most important thing sits near the top left. Order the rest by importance, and indent what belongs to the item above.
- Each screen has a few vertical lines that everything starts on: the page title, the toolbar, the table text and the cards share one left edge.
- Text aligns left. Numbers that people compare align right, with the same number of decimals. Icons center on their text line.
- Only containers sit on columns: cards, tables, forms. Buttons and icons use the spacing table.

## Page width

| Content | Width |
| --- | --- |
| Dashboards, lists, search, settings | 1280 at most, centered |
| Reading and long forms | 900 at most. Text lines of 40 to 60 characters, 75 at most |
| Boards, maps, wide tables | The full window |

When a page needs columns, divide it by two: halves, then quarters, with 16 between them. Use thirds only for three equal things. On a phone, use one column, or two for small cards.

## Window width

| Window | Panes | Changes |
| --- | --- | --- |
| Below 600 | 1 | Navigation behind a button or at the bottom. A detail opens as its own page. Touch targets of 44 |
| 600 to 839 | 1. Two only for light content, such as settings | |
| 840 to 1599 | 2: a list beside its detail, or main content with a side panel of 360 to 400 | Navigation visible |
| From 1600 | 2 or 3 | Show more content. Do not stretch the same content |

These widths are for the page shell. A component inside it changes at the width where its own content stops fitting: see `responsive-strategy`. The same functions exist at every width; only what is visible at once changes.

## Check the real page

```sh
node ~/.link-stack/skills/ui-craft/scripts/check-layout.mjs <localhost URL> [--state <Playwright storage state for a signed-in app>] [--out <folder>]
```

It opens the page in a hidden browser at 390, 768, 1280 and 1600, measures it, and saves a screenshot of each.

1. Fix what it lists, in the parent or the token, not on the one element. Run it again.
2. Look at all four screenshots, because it cannot judge these: the most important thing is the most obvious, groups are clear without lines, edges line up, and nothing looks crowded or lost.
3. Fix what you see. Done when it lists nothing you cannot explain, and all four screenshots pass.

An app that must differ, for a client or for density, writes only its differences and their reason in `DESIGN.md` in its root. Read that file first when it exists: it wins over this one.
