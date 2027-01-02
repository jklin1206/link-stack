# Sizes: narrow, wide, phone

`patterns/spacing.rules.md` and `patterns/phone.rules.md` in the library have the widths, and what a phone needs. Read this when something breaks between two widths, or is cut, covered or zoomed.

## Where a change goes

- **At the width where the content stops fitting**, not at the width of a device. Make it narrower until a label wraps or a value is cut, with real data and the longest language.
- **A part asks its container** (`@container`). Only the page frame asks the window (`@media`).
- Write `rem` in container queries and `em` in media queries, as ranges: `(width >= 48em)`. Then larger text gets the narrow layout sooner, and nothing overlaps at exactly 768.
- Try a layout that needs no query first: a row that wraps, or `repeat(auto-fit, minmax(min(16rem, 100%), 1fr))`.
- An element cannot ask itself: the container is its wrapper. In a parent that shrinks to its content it collapses to zero, so give it `flex: 1; min-width: 0`.
- Ask `(pointer: coarse)` and `(hover: hover)` about input, never the width.

## What it becomes

| From | To | When |
| --- | --- | --- |
| List and detail | One of them, with Back to the same scroll position | The detail would be under 26rem |
| Toolbar | The least important actions go into More, never the main one | They do not fit, measured |
| Form in two columns | One, with the main button over the full width | A field gets shorter than its longest value |
| Dialog | A sheet from the bottom | On a phone |

## A real phone

| Problem | Do |
| --- | --- |
| The bottom is under the browser's bar | `100dvh` for an app, `100svh` for an opening screen, after a `100vh` fallback |
| The keyboard covers the message box | `interactive-widget=resizes-content` for Android, `visualViewport` for iOS |
| The keyboard covers the button of a short form | Wait until `scroll` and `resize` on the window and `visualViewport` stop, then scroll just enough to show the field and the button. Again after an error appears, never on every scroll. Too short to scroll: an empty block at the end, gone when the keyboard closes |
| The keyboard closes and opens again on a wrong value | For a touch press on the button, `preventDefault` on `mousedown` while the field has the focus. The click still sends |
| The notch or the home bar covers something | `viewport-fit=cover`, then `max(16px, env(safe-area-inset-bottom))` |
| A bar at the bottom is too low or too tall with the home bar | The inset comes on top of its height. Count it once, and keep the same total free at the end of the page |
| The page zooms when a field gets the focus | 16 px text in the field. Never block zoom |
| The page scrolls sideways | `min-width: 0` on the flex child, `overflow-wrap: anywhere` on addresses, `max-width: 100%` on images |
| The page behind a sheet scrolls | `overscroll-behavior: contain` on the scroller |

## See it

Drag from 320 to 1600 slowly and watch each change. Then zoom the page to 200%, set the text of the browser to 20 px, and open the keyboard on a phone size.
