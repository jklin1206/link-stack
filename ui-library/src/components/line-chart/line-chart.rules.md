---
name: Line chart
summary: How numbers move over time.
find:
  - trend over time
  - graph of orders per week
  - area chart
  - actual against target
  - switch between 7, 30 and 90 days
  - chart that animates when the range changes
---

## Use it for

People ask whether it goes up or down.

## Don't use it for

They compare a few things at one moment. Use bars.

Instead: bar-chart, sparkline, stat

## Rules

- One to four lines. More need separate charts.
- One scale. Never two.
- The numbers are one press away, as a table.
- A limit is a named dashed line.
- A new range moves the view along the same line, so people keep their place. Keep the labels the same for the same day.
- Arrows, Home and End read the points.
- The axis ends just above the highest value, and whole things get whole steps.
- A hover, the focus, or a press and slide reads a point: its value, its date and its change. `hrefOf` or `onOpen` makes each point a link.
- A chooser for this chart alone is `period`. While `loading`, the old data stays.
