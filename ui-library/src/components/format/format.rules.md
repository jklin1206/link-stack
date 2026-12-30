---
name: Format
file: format
summary: Writes numbers, money, sizes, times and lists the way people read them.
find:
  - format currency
  - format money and percent
  - human readable file size
  - abbreviate large numbers like 1.2K
  - pluralize a count
  - format a duration
  - shorten a long file name in the middle
---

## Use it for

A number, an amount, a size or a date goes on screen.

## Don't use it for

A time in the past that must stay true. Use time ago.

Instead: time-ago, rolling-number

## Rules

- The currency belongs to the amount, never to the reader.
- A value that nobody knows is a dash. A zero is a zero.
- Short numbers go in tiles and on axes. A table has the full ones.
- A little is "<0.1%", and nearly done is never "100%".
- One locale for the whole app. `formats({ locale })` makes the same helpers for it, on the server and in the browser.
