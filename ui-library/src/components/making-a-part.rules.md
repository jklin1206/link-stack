# Making a part

A part decides these things, so an app needs no rule for them. Keep them when you write or change one. `DESIGN.md` and `patterns/` hold too.

## It loses nothing

- A press outside never closes a box with typed text, and nothing closes one while it saves: `useSafeClose`.
- Pass a callback that saves or sends through `useTasks`. It keeps the wait and the failure, and blocks a second press. The part shows both, and leaves its button on to try again.
- A message with Undo stays while the person is at that place, and at least 10 seconds. A person who looked away must still get the row back.
- A confirmation starts with the focus on Cancel, or on the field when a name must be typed.
- After a decision opens the next item, its buttons take no press for 400 ms: `useSettled`. After a key, the focus goes to the title.

## It looks like the others

- Colors, font and corners come only from the variables in `base.css`.
- With the focus, a field gets a 2 px line in the accent, inside its edge. No halo. A wrong field gets a red line, also with the focus, and no red fill.
- A chosen option in a form keeps its surface, with a 2 px line in the accent and a filled mark.
- The side menu stays light and quiet, with the current place in a pale fill.
- An icon beside text of 500 or 600 has a line of 2 px: set `--part-icon-line: 2` on what holds both. Beside regular text it stays 1.5.
- A picture gets a hairline of `--part-picture-line` inside its edge, so a white one does not melt into the page.
- Soft edges at rest. A dark frame around everything hides what matters, and `base.css` brings full lines back with high contrast.
- See-through material is only for what floats over content, and never one on another.
- A part has no outer margin, and looks at its own width, not at the window.

## It stays still

- Motion comes from `motion.ts` and the times in `base.css`. Only a sign of running work loops: a spinner, `shine` on `Thinking` and the light in `SourceFlow`, and it stops with the work. Keys are instant, and so is the focus ring. With reduced motion, only a layer and a changed icon fade.
- A press goes to `--part-press-scale` in `--part-press`. A menu opens in `--part-open`, a dialog in `--part-open-large`, and both close in `--part-close`. `data-often` on a popup skips its opening.
- A menu grows from its button, and a dialog drifts in from the side of the press. A thing leaves the way it came.
- A row that leaves a table does not fade, because it cannot leave its columns. The others close the gap. In a list it fades.
- A dialog does not change its height under the pointer.
- The first column of a table stays in view, and the head too with `tall`, or with `sticks` when the columns fit. A shadow shows that more is under them, and only then.
- A message never covers the thing it is about, and never pushes the page.
- In a talk, the view follows the newest line until the person scrolls up. Stop is a button of its own, and Escape stops too.

## Everyone can use it

- Native elements first. A wrong `role` is worse than none. A row of choices that stays on the page is a radio group, never a listbox.
- Tab goes from part to part, arrows move inside one, Escape closes the newest layer. A drag also has a button or a menu.
- A layer takes the focus and gives it back. The page behind a dialog is `inert`. A focus given back changes nothing.
- When a button goes away, the next one in its part takes the focus: `keyboard.ts`.
- A wrong field has `aria-invalid` and points to its message. A chart has words for what it shows.
- A target is 24 by 24 at least, and 44 under a finger, with unseen room around a small thing. Two targets never overlap.
- A press on a row opens it, except when the person chose text in it.
