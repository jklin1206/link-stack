# Controls and waiting

The library's parts hold these states already, and "Time" in `~/.link-stack/ui-library/rules/behavior.md` says what shows after how long. Read this when a control of an app's own feels dead, changes its size while it works, or feels slow.

## Controls

| Moment | What the control does |
| --- | --- |
| Hover | A faint layer fades in, only inside `@media (hover: hover)` |
| Press | Scale 0.97 and a darker layer. 0.98 for a wide control, 0.92 for a small round one. Joined buttons get the layer only |
| Keyboard focus | A 2 px ring with a 2 px gap, there from the first frame |
| Working | The label keeps its place and width, with a spinner over or beside it |
| Done | A check or a word ("Copied") in the same space for about a second |
| Wrong | The message sits under the field, in a line that was reserved |

- **Style from the attribute that assistive technology reads**, such as `aria-current` or `aria-pressed`. Then the two cannot differ.
- **Never `disabled` on a button while it works**, because the focus falls to the page. Use `aria-disabled` and `aria-busy`, and ignore the press.
- **A card is one link.** Its other actions stay outside the link, and ⌘-click still works.
- Show a problem when the person leaves the field or sends, not while they type the first time.
- Give `type`, `inputmode` and `autocomplete`, so the right keyboard and the password manager come. `type="number"` is only for a real amount.
- Never block paste or filter keys while a person types. Trim, then check.
- With your own messages, put `novalidate` on the form. Without it the browser stops the send first.

## Waiting

- **Show the result at once and save behind it** for a like, a rename, a reorder or a message. When it fails, put it back and say what failed. Never for money, a final delete or a value the server works out.
- **The latest action wins.** Drop a late answer to an older one.
- **A skeleton is the real component without data**: the same container, gaps and rows. Never over content that is already there.
- **The space is there before the content**: width and height on images, a box for late banners, `scrollbar-gutter: stable`.
- A spinner that showed stays for at least 0.5 s. A bar never starts again for a second phase.
- Work over 10 s says what happens now, how to stop it, and goes on when the person leaves.
- Fetch the next likely page on hover, focus or press.

`node scripts/check-perceived-speed.mjs --url <URL> [--throttle]` measures layout shift and the largest paint in a hidden browser.
