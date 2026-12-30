---
name: Tabs
summary: Parts of one page, one at a time.
find:
  - split a page into sections
  - tabbed page
  - switch between details and history
---

## Use it for

A page has two to six parts, and people need one at a time.

## Don't use it for

People compare the parts. Show them together.

Instead: segmented-control, side-menu

## Rules

- One or two words each.
- A count only when it helps to decide.
- Arrow keys move between them.
- The line moves on the press. When the new value comes later, `onChange` returns a promise.
- With `href` a tab is a real link.
