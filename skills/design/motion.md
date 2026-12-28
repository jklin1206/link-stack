# Motion

`rules/behavior.md` in the library has the rules and `motion.ts` in the library has the code: `glideRows`, `fadeOut`, `enter`, `leave`, `swap`, `growFromPress`. The library's parts already move. Read this to decide whether something moves, to repair motion, or to write motion the library does not have.

## Should it move?

Stop at the first question that fails. "The motion is already right" is a valid result.

| Question | It fails when |
| --- | --- |
| How often? | A key starts it, or people see it 100 times a day. At tens of times a day only a faint, fast effect passes |
| Why? | You cannot name one: feedback, where it came from or went, a change of state, softening a jump. Delight counts only for rare moments |
| How fast? | It needs more than 300 ms |
| Does it help the work? | It moves data that the person reads or acts on |

## Values

| What | Time in ms | Curve |
| --- | --- | --- |
| Press, release | 100, 220 | press at once; no overshoot on release |
| A box, menu or row arrives | 200 | `cubic-bezier(0.23, 1, 0.32, 1)` |
| It leaves | 140 | `cubic-bezier(0.4, 0, 1, 1)`. Leaving is faster than arriving |
| A thing on screen changes place | 280 | `cubic-bezier(0.65, 0, 0.25, 1)` |
| Tooltip | 140, after 450 of hover. At once with the keyboard, or when another one was just open | as a box |
| Many arrive at once, at first load only | 30 apart, 240 in total at most | as a box |

- Animate `transform`, `opacity` and `clip-path`. `top`, `width`, `height` and `margin` lay out the page in every frame.
- Name the properties. `transition: all` also catches moves, so a dragged row lags.
- Use transitions, or read the present place first. Keyframes start again from zero when a person changes their mind.
- Never `ease-in` for something that arrives, never `scale(0)` (0.96 is the smallest start), no bounce.
- Media queries do not stop JavaScript motion: check `matchMedia('(prefers-reduced-motion: reduce)')` there too. Reduced means no movement; a fade of up to 150 ms may stay, and the change itself always happens.

## Rows that are added, removed, sorted or filtered

- **Identity first.** A row can glide only when it is the same element before and after. Key it by a stable id, never by index, a random value or `id-index`.
- Measure the places, change the list, then move each row from its old place with `transform`. All land together, with no stagger. The list's own height is one animation.
- In a list, a row that leaves fades while the others close the gap (`fadeOut`). In a table it does not fade. A new row fades in while the others glide (`glideRows`).
- Rows that cross need an opaque background, and the one that travels furthest is on top. Rows nobody sees do not move.
- `height: auto` does not animate. For a block that opens, use a grid from `0fr` to `1fr` with an inner `min-height: 0; overflow: hidden`. The `max-height: 1000px` trick rushes and stalls.
- **The reader's row never moves by itself.** New items above it wait behind a "3 new" button, unless the person is at the top.
- Dragging: the row follows the hand and the others part. On the keyboard, Space lifts, arrows move, Space drops, Escape puts it back, and each step is said. A "Move up, Move down" menu is the least.
- When the focused row goes, the focus goes to the next one first.

## Menus, dialogs, sheets, details

- A menu, popover or tooltip grows from the point nearest its button, scale 0.96 to 1. Use the variable of the component library, `--transform-origin` in Base UI. A flipped menu flips its origin.
- It is opaque early: a half-clear box that still grows looks like two things.
- A sheet slides from its edge, with no fade of its own. The backdrop only fades.
- A card that becomes its detail keeps one uniform scale and crops the rest, so the text never stretches. It closes into where the card is now. When the card is gone, it fades in place.
- A one-line message box that grows does it over the content, and never closes while it holds text.
- The focus goes in when the opening starts, with `preventScroll`. Closed means `hidden`, not clear: a layer at opacity 0 still takes Tab.

## Digits, labels, streamed text

- Only what changed moves. Numbers use tabular figures and line up from the decimal point. Up rolls up, down rolls down.
- Never count through every number, and never roll a table of live prices: tint the changed cell for a second.
- A label with two states keeps the width of the wider one: put both in one grid cell.
- Add streamed text to the end and leave earlier text alone. Render Markdown once per finished block. Align left. No `text-wrap: balance` until it ends.
- A ticking value is not a live region. Say the milestones.

## From page to page

- Only the page moves, on one axis, by up to 40 px. Tabs move their panel by 24. The header, the side menu and the tab bar stand still.
- Direction comes from where the person goes: deeper from the right, up and back from the left, unrelated sections with a fade.
- **Ready in 100 ms, or no slide.** Load first, with the old page alive. When it is late, fade in 160 ms. Never `await` a fetch inside `startViewTransition`: the page freezes.
- One item at a time travels to its detail, in at most three small parts. The same `view-transition-name` twice on a page stops everything.
- A new navigation skips the running one. Put the scroll back before the new page is captured, never after.

## One pass over an app

List each moment where something appears, leaves, moves or changes, with file and line, and how often one person sees it in a day. Put each through the four questions. Look for: content that swaps at once, a menu with no link to its button, a press with no answer, a row that jumps, motion on a key, `ease-in`, `transition: all`, many almost equal durations.

Report at most 7 changes, best effect for least work first, then up to 5 places you rejected with the question that stopped each, then the one to do first. Say what someone must feel in the app, because code cannot show it.
