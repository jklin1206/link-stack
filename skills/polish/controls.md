# Controls and waiting

The library's parts hold these states already. Read this for a control of an app's own, or when something feels dead, changes its size while it works, or feels slow.

## Every state has an answer

| Moment | What the control does |
| --- | --- |
| Hover | A faint layer of the label color fades in, 160 ms, only inside `@media (hover: hover)`, so it does not stick after a tap |
| Press | Scale 0.97 and a darker layer. 0.98 for a wide control or a card, 0.92 for a small round one. Joined buttons get the layer only, because one scaled item breaks the row |
| Keyboard focus | A 2 px ring with a 2 px gap that follows the corner, there from the first frame |
| Off | Pale, no hover, no press, `cursor: default`. The reason is in view or one hover or focus away |
| Working | The label keeps its place and its width, a spinner sits over or beside it, and more presses do nothing |
| Done | A check or a word ("Copied") in the same space for about a second, then the label returns |
| Wrong | The message sits right under the field with its line reserved, and says how to repair it |
| Chosen, current | The attribute flips and the style follows it, with a cue that is not only color |

- **Style from the attribute that assistive technology reads**: `aria-current`, `aria-selected`, `aria-pressed`, `aria-checked`, `aria-expanded`. Then the two cannot differ.
- **Never `disabled` on a button while it works.** The focus falls to the page. Use `aria-disabled` and `aria-busy`, and ignore the press. Never both `disabled` and `aria-disabled`.
- **Never `outline: none` without a new ring in the same rule.** For high contrast, keep a clear outline beside a ring made with `box-shadow`.
- **A small icon grows its target** with padding or a `::before`, never with margin. A decorative layer over a control gets `pointer-events: none`.
- **A card is one link.** Other actions stay outside it. A real link keeps ⌘-click and middle click.
- Show a problem on leaving the field or on sending, not while the person types the first time. Clear it as soon as it is right.
- `user-select: none` on buttons only. `touch-action: manipulation` on controls. `cursor: pointer` never on something that is off.

### Fields

- Give `type`, `inputmode` and `autocomplete` so the right keyboard and the password manager come: `email`, `tel`, `one-time-code`, `new-password`; `inputmode="decimal"` for money, `numeric` for a code. `type="number"` only for a real amount.
- Never block paste or filter keys while a person types. Trim, then check.
- With your own messages, put `novalidate` on the form. Without it the browser stops the send first.
- Warn before a person leaves with unsaved changes. A new render never resets what they typed.
- 16 px text in a field on touch, or iOS zooms the page.

## Waiting

`rules/behavior.md` in the library says what shows after how long. When you do not know how long something takes, measure it on a slow connection.

| Situation | Do |
| --- | --- |
| Like, rename, reorder, a switch, send a message | Show the result at once, save behind it. When it fails, put it back quietly and say what failed. Only when the server nearly always agrees: never for money, a final delete or a value the server works out |
| Save | Keep the old content, mark the place as `aria-busy`, spinner in that place. Once shown it stays for at least 0.5 s |
| Search, filter, refresh or turn the page of a list | The old rows stay, with a line at the top |
| First load of a known layout | The final layout without its data |
| A job with a known amount | One bar for the whole job, with the count in words. Over 10 s: what happens now, time left, a way to stop, and it goes on when the person leaves |
| The next likely page | Fetch it on hover (65 ms), focus or press |

- **The space is there before the content.** Width and height on images, a fixed box for embeds and late banners, a reserved line for messages, `scrollbar-gutter: stable`.
- **A skeleton is the real component without data**: the same container, gaps and number of rows, one bar per line of text at that line's height. Never over content that is already there. Never one grey block for a list.
- **Refreshing never empties the screen.** A spinner replaces nothing.
- A bar never goes back, never claims to be done, and never starts again for a second phase. Show a number only when it is real.
- The latest action wins. A late answer to an older one is dropped.
- The largest image loads first and never lazily. Images below the fold do. Fonts use `font-display: swap`.
- On the server, send the shell first. Each slow section goes into a slot that has its size. One boundary per section, not per card.

`node scripts/check-perceived-speed.mjs --url <URL> [--throttle]` measures layout shift and the largest paint in a hidden browser.
