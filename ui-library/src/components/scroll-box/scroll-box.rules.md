---
name: Scroll box
summary: A list that scrolls in its own box, with a soft edge while more is below.
find:
  - fade at the edge of a scrolling list
  - progressive blur at the bottom
  - list with a fixed height that scrolls
  - hint that there is more below
---

## Use it for

A long list or text gets a fixed height inside a card, and people must see that it goes on.

## Don't use it for

The page itself can scroll, or the row goes sideways. Let the page scroll, or use the edge strip.

Instead: edge-strip, table, pagination

## Rules

- The blur gets lower near the end and is gone there, so the last row is always sharp.
- It takes no press. The keyboard brings a row clear of it.
- The content stands 8 px in, so that every focus ring in it is whole. Do not cut that room away.
- One in a view. A scroll box in another traps the wheel.
- With less transparency or more contrast there is no blur, and the scroll bar tells it.
