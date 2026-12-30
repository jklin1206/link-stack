---
name: Swap
summary: One place at a time, changed in one short step.
find:
  - change views without a blank flash
  - keep the old page while the next one loads
  - go back to the same scroll spot
  - page transition inside a panel
  - show one detail after another
---

## Use it for

A part of the screen shows another record or view, such as the detail beside a list.

## Don't use it for

Both must stay in view. Use the split view or a drawer.

Instead: split-view, tabs, drawer

## Rules

- What was there stays, and takes no press, until the new place is `ready`. A wait of 300 ms shows a line at the top.
- Narrow, `forward` slides in from the right and `back` from the left. Wide, it only fades.
- Each place keeps its scroll spot. The focus goes to the new title.
- By keyboard and with reduced motion the change is instant.
- A new press never waits for the one before. The last one wins.
