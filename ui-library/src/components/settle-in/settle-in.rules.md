---
name: Settle in
summary: Loaded rows come into focus, once.
find:
  - rows fade in when results load
  - blur fade
  - soft entrance after loading
  - reveal the loaded list
---

## Use it for

Results take the place of a skeleton, and the change would else be a hard cut.

## Don't use it for

The rows were there before, or one is added. Then the list itself moves them, or nothing does.

Instead: skeleton, swap, activity-feed

## Rules

- It never delays reading: every row is there from the first frame, and all is still within 300 ms.
- It plays once, when it first shows. Never on scroll, and never again for a new sort or filter.
- After a key press and with reduced motion, the rows are just there.
