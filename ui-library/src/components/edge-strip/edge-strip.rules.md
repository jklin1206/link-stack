---
name: Edge strip
summary: A row of things that may not fit.
find:
  - horizontal scrolling row
  - toolbar that does not fit on a phone
  - scroll sideways with a fade at the edge
  - overflowing row of buttons
---

## Use it for

A row of tools, chips or tags must stay on one line, also on a phone.

## Don't use it for

There are four or fewer. Use a grid that fits.

Instead: tabs, view-tabs, filter-chips, button-group

## Rules

- It scrolls sideways by touch, wheel and arrow keys, and fades where more is.
- The chosen thing comes into view: `aria-pressed`, `aria-selected` or `aria-current` marks it.
- With `aria-label` it is a toolbar with one tab stop.
- Set `ownKeys` when the things move their own focus, such as links.
