# Tables and charts

`Table`, `TableScreen`, `BulkBar`, the charts and `format.ts` in the library do most of this. Read it to repair a table or chart of an app's own, or to choose how one should work. The rules for lists are in `rules/behavior.md` in the library, and those for phones and edges in `DESIGN.md`.

## Tables

### Shape

- **The data never sets a width.** `table-layout: fixed`, one `<col>` per column, one column that takes the rest. Else the columns jump when data loads, sorts or pages.
- **What sticks is opaque**, stacked: cells, then the pinned column, then the head, then their corner. Make the whole `<thead>` sticky, not each `<th>`. Use `border-collapse: separate` with `border-spacing: 0`.
- The checkbox and the name stay at the left while the rest scrolls sideways.
- Numbers and their heading align right in tabular figures, with equal decimals and the unit in the heading. Dates align left, in one format per column.
- Cut text gets an ellipsis, and a tooltip only when it is cut.
- A status is a soft tag with a word, one per cell.
- The height of a row is the person's choice and is remembered. The row they read stays where it is.

### Sort, choose, open

- The heading is a `<button>`, and `aria-sort` sits on its `<th>`. Up, down, then the first order again. One arrow that turns, never two that swap.
- Sort by the value, not by the text on screen. Text with `Intl.Collator({ numeric: true })`, so Item 10 follows Item 9. Equal rows keep their order.
- **The order is state, not the order of the elements.** New data is sorted before it shows. With data on the server, sort, filter and "choose all" happen there.
- Real checkboxes in the first column. Shift-click takes the range. The box in the head is half set when some are chosen (`indeterminate` is a property, not an attribute). Escape clears.
- The bar for chosen rows floats over the bottom and does not push the table.
- A press on a row opens it. It does not when it hits a control, ends a choice of text, or moved more than 4 px. The name is a real link, for ⌘-click and the keyboard.
- Row actions that show on hover also show on focus and for a chosen row, and always on touch. Their room is reserved.

### Edit and resize

- The editor lies over the cell with the same type, so nothing moves. Enter and Tab save, Escape cancels. When saving fails, the old value returns with the reason.
- A column's divider has a target of 8 px, stops at a least and a most, fits the widest value on a double click, and has a keyboard way (Shift and arrows). Widths are remembered.
- A detail row opens to its measured height.

### Keyboard

`role="grid"` promises arrow keys: one Tab stop, arrows between cells, Home and End, Enter to go into a cell, Escape to come out. A table that only shows data stays a plain `<table>`.

### Loading, empty, failed

The head always stays. First load: rows of placeholders in the real columns. Empty: one row that says why, with the way out ("Clear filters"). Failed: the old rows stay, with a row on top that says so and Retry.

### Many rows

| People | Use |
| --- | --- |
| Look up, compare, come back: invoices, people, audits | Pages of 25, 50 or 100, in the address |
| Browse a stream: logs, activity | More rows as they scroll, with a count, and nothing below the list |

Never both. From about 300 rows, draw only those in view: one fixed height per row, head in the same scroller, `aria-rowcount` and `aria-rowindex`, the choice kept in data, the focused row kept mounted.

## Charts

- **One object.** Each change goes from what is on screen to what is true now. Line, area, dots, axes and labels share one time and curve. Nothing is cleared and drawn again.
- **A new range is a camera move.** The same day slides to its new place. Do not animate two raw `d` strings with a different number of points: draw both through the same dates, or resample them, or the line scrambles.
- **The scale holds.** Round steps, 3 to 6 marks. Bars and areas start at zero. When new data still fits and fills more than 60%, the scale does not change.
- Marks belong to values ("$2k", "Dec 14"), so shared ones move and the others fade. Time marks sit on real boundaries: midnight, Monday, the first of the month.
- When a ranking changes, each bar keeps its identity and moves with its label.
- **The whole plot is the hover area.** The guide snaps to the nearest point. One tooltip holds all series, the value first. It changes sides near the edge and never covers the line.
- **The legend dims, it does not delete.** The last series cannot be hidden. A color belongs to a series, never to a position.
- A line stays smooth without passing its points (monotone).
- Live data slides at a steady speed. Redrawing each tick jumps.
- When there is no data, say so inside the plot. When loading again, keep the old chart.
- **Keyboard**: one Tab stop with a name. Arrows move the guide by a point, Home and End go to the ends. The value is said. "View as table" gives the same numbers. A legend item is a button with `aria-pressed`.
- Colors: take them from the library's look. Never color alone.
