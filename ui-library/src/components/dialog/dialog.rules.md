---
name: Dialog
summary: One small job over the page.
find:
  - modal window
  - popup form to create something
  - overlay
---

## Use it for

A short task needs the full attention, such as naming a new thing.

## Don't use it for

It is long. Use a drawer or a page.

Instead: drawer, confirm-dialog, popover

## Rules

- One job, and one main button that names it.
- The browser's own form check is off. The app says what is wrong with `problem` on a field.
- It closes when the action works, and stays with the reason when it fails.
- Escape closes it. A press outside does too, until something is typed.
- It grows a little from the press that opened it, and leaves faster than it comes.
- A long body scrolls and the buttons stay in view.
- On close the focus goes to what opened it, or else to `returnTo` or the nearest neighbor.
