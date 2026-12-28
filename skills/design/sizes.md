# Sizes: narrow, wide, phone

`DESIGN.md` has the widths and what a phone needs. Read this when something breaks between two widths, is cut, covered or zoomed, or when a part must work in a panel as well as a page.

## Where a change goes

- **At the width where the content stops fitting**, not at the width of a device. Add the least useful width of each part, the gaps and the padding. Or make it narrower until the first thing breaks: a label wraps, a value is cut, a column is crushed. Use real data and the longest language you ship.
- **A part asks its container** (`@container`). Only the page frame asks the window (`@media`). The same part sits in a page, a panel and a dialog.
- Write `rem` in container queries and `em` in media queries, as ranges: `(width >= 48em)`. Then larger text gets the narrow layout sooner, and nothing overlaps at exactly 768.
- One direction per part: start narrow and add, or, for a dense desktop tool, start wide.
- The outer frame changes 8 to 16 px before the inner part would break. Else the part flips twice.
- Try a layout that needs no query first: a stack, a row that wraps, `repeat(auto-fit, minmax(min(16rem, 100%), 1fr))`.

**Traps of `@container`.** An element cannot ask itself: the container is the wrapper. In a parent that shrinks to its content it collapses to zero, so give it `flex: 1; min-width: 0`. `container-type: size` also needs a height.

## What it becomes

| From | To | When |
| --- | --- | --- |
| Side menu | Icons only, each with a tooltip | The main column would get too narrow |
| Side menu | A bar at the bottom, 5 places at most, icon over word | On a phone |
| Side menu | A drawer behind a menu button | More than 5 places, or a tree |
| Table | Rows with a name, the deciding values and the status, same order | Narrower than its columns need |
| List and detail | One of them, with Back to the same scroll position | The detail would be under 26rem |
| Toolbar | The least important actions go into More. The main one never does | They do not fit, measured |
| Form in two columns | One, labels above, the main button over the full width | A field gets shorter than its longest value |
| Dialog | A sheet from the bottom | On a phone |
| Tooltip, hover card | Opens on a tap | By input, never by width |

A change that the person caused, such as closing the side menu, may glide. Dragging the window changes at once.

## What may grow with the window

Only page edges, the space between sections, and titles of pages. Never control text, icons, padding inside a control, or row heights. A fluid value keeps a `rem` part: `clamp(1rem, 0.9rem + 0.43vw, 1.25rem)`. With `vw` alone, text gets smaller when a person zooms in. Keep the largest at most 2.5 times the smallest.

In this library, sizes are steps, so change to another step rather than sliding between them.

## A real phone

| Problem | Do |
| --- | --- |
| The bottom is under the browser's bar | `100dvh` for an app, `100svh` for an opening screen, after a `100vh` fallback |
| The keyboard covers the message box | `interactive-widget=resizes-content` for Android, `visualViewport` for iOS |
| The notch or the home bar covers something | `viewport-fit=cover`, then `max(16px, env(safe-area-inset-bottom))` |
| The page zooms when a field gets the focus | 16 px text in the field. Never `maximum-scale=1` or `user-scalable=no` |
| Actions never appear | They wait for a hover. Hide until hover only inside `(hover: hover) and (pointer: fine)` |
| The page scrolls sideways | A fixed width, a long word or an image. `min-width: 0` on the flex child, `overflow-wrap: anywhere` on addresses, `max-width: 100%` on images |
| The page behind a sheet scrolls | `overscroll-behavior: contain` on the scroller |

Input is not width. A laptop can have touch, and a tablet can have a mouse: ask `(pointer: coarse)` and `(hover: hover)`, not the window.

## See it

Drag from 320 to 1600 slowly and watch each change. Then zoom the page to 200%, set the text of the browser to 20 px, and open the keyboard on a phone size.
