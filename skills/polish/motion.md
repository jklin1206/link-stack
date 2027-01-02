# Motion

The rules are in `~/.link-stack/ui-library/patterns/motion.rules.md`, and the times, curves and code in `src/base/motion.ts` there. The library's parts already move. Read this to repair motion, or to write motion the library does not have.

## Should it move?

Stop at the first question that fails. "The motion is already right" is a valid result.

| Question | It fails when |
| --- | --- |
| How often? | A key starts it, or people see it 100 times a day. At tens of times a day, only a faint, fast effect passes |
| Why? | You cannot name one: feedback, where it came from or went, a change of state, softening a jump |
| Does it help the work? | It moves data that the person reads or acts on |

## Traps

- **Animate `transform`, `opacity` and `clip-path`** only. Name them, because `transition: all` makes a dragged row lag.
- **Keyframes start again from zero** when a person changes their mind. Use transitions, or read the present place first.
- **Media queries do not stop JavaScript motion.** Check `prefers-reduced-motion` there too. The change itself always happens.
- **With reduced motion a decorative loop stops**, such as a marquee or a pulse. A shorter time only makes it run faster. A mark that says "working" may stay, slower.
- **An entrance lets go of its `transform`.** Write only `from`, with `animation-fill-mode: backwards`. With `both` or `forwards`, even `translateY(0)` stays, and a `fixed` child then scrolls with the box. Scroll after the entrance to see it. What must stay fixed during the motion too goes outside the box.
- **A row glides only when it is the same element** before and after. Key it by a stable id.
- **The reader's row never moves by itself.** New items above it wait behind a "3 new" button, unless the person is at the top.
- **A box is opaque early.** A half-clear box that still grows looks like two things.
- **Closed means `hidden`.** A layer at opacity 0 still takes Tab.
- **A block that opens** is a grid from `0fr` to `1fr` with an inner `min-height: 0; overflow: hidden`.
- **A card that becomes its detail** keeps one scale and crops the rest, so its text never stretches.
- **Between pages**, only the page moves, and only when the next one is ready in 100 ms. Never `await` a fetch inside `startViewTransition`: the page freezes.
- **Streamed text** goes on the end and leaves earlier text alone. Render Markdown once per finished block.
- **Never roll a table of live prices.** Tint the changed cell for a second.

## What a hand drags

Use the library's part or Base UI's drawer first. For a drag of your own:

- **Start from where it is on screen** (`getComputedStyle(box).transform`) at the press. The state already holds the target, so starting there makes it jump.
- **It leaves by distance or by a flick** towards the way out. A flick back cancels, also past the distance.
- **The speed is that of the last move**, and zero when that was over 50 ms before the release. An average, such as `info.velocity` in Motion, hides a quick flick back.
- **`pointercancel` is not a release.** The browser took over, so the thing goes back. Motion calls `onDragEnd` for it too.
- **It leaves past the edge of the window**, not by its own width.
- **Hold to confirm** acts from a timer that starts at the press, never from `transitionend`, which can come early on a second press. Each press fills from empty. Sliding off cancels: on touch, compare the finger with the box on `pointermove`, because `pointerleave` does not come.

## Replay it slowly

Speed hides flaws. Start the change, then run this at once in the page:

```js
document.getAnimations().forEach((each) => (each.playbackRate = 0.1));
```

Look for text that appears while its box still moves, a cut edge, a gap that closes late, a jump of 1 or 2 px at the end, and a menu that grows from its middle and not from its button. Fix it, then look again at full speed.

## One pass over an app

List each moment where something appears, leaves, moves or changes, with file and line, and how often one person sees it in a day. Put each through the questions. Report at most 7 changes, best effect for least work first, then up to 5 places you rejected and why.
