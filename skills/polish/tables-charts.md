# Tables and charts

Use the library's `table`, `data-grid` and charts. Their rules and "Lists" in `~/.link-stack/ui-library/rules/behavior.md` say how they work. Read this only to repair a table or chart that an app built itself, when it cannot change to one of those.

## Tables

- **The data never sets a width.** `table-layout: fixed`, one `<col>` per column, and one column that takes the rest. Else the columns jump when data loads or sorts.
- **What sticks is opaque**: cells, then the pinned column, then the head, then their corner. Make the whole `<thead>` sticky, with `border-collapse: separate`.
- **Sort by the value**, not by the text on screen. Text with `Intl.Collator({ numeric: true })`, so Item 10 follows Item 9. Equal rows keep their order. New data is sorted before it shows.
- The heading is a `<button>`, and `aria-sort` sits on its `<th>`. `indeterminate` is a property, not an attribute.
- The bar for chosen rows floats over the bottom and does not push the table.
- An editor lies over its cell with the same type, so nothing moves. Enter and Tab save, Escape cancels.
- `role="grid"` promises arrow keys. A table that only shows data stays a plain `<table>`.
- The head stays while rows load, when there are none and when they fail.

| People | Use |
| --- | --- |
| Look up, compare, come back: invoices, people | Pages, with the page in the address |
| Browse a stream: logs, activity | More rows as they scroll, and nothing below the list |

From about 300 rows, draw only those in view, with one fixed height per row, `aria-rowcount`, and the focused row kept mounted.

## Charts

- **A new range is a camera move.** The same day slides to its new place. Two raw `d` strings with a different number of points scramble the line: draw both through the same dates.
- **The scale holds.** Bars and areas start at zero. When new data still fits and fills more than 60%, the scale does not change.
- **The whole plot is the hover area.** One tooltip holds all series, changes sides near the edge and never covers the line.
- **The legend dims, it does not delete.** A color belongs to a series, never to a position.
- A smooth line never passes its points (monotone). Time marks sit on real boundaries: midnight, Monday, the first of the month.
- When there is no data, say so inside the plot. When loading again, keep the old chart.
- Arrows move the guide by a point and the value is said. "View as table" gives the same numbers.
