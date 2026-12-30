---
name: Data grid
summary: Thousands of rows, with cells to choose and copy like in a spreadsheet.
find:
  - ten thousand rows
  - spreadsheet to copy cells from
  - virtual scrolling for a large list
  - resize and pin columns
  - sort by several columns
---

## Use it for

People look through thousands of rows, compare columns and take cells to a spreadsheet.

## Don't use it for

There are a few hundred rows, or each row has an action. Use the table.

Instead: table, table-screen, report-table

## Rules

- It draws only the rows in view, so ten thousand rows scroll smoothly.
- A press on a heading sorts. Shift and a press sorts by one more column.
- Drag over cells, or Shift and the arrows, to choose them. ⌘C copies them for a spreadsheet.
- The first column stays in view. The menu of a heading keeps others in view too, while there is room.
- The line between two headings sets the width, by hand or with Shift and the arrows.
- Keep what `onLayout` gives, so the grid is the same tomorrow.
- When it is narrow, each row takes two lines, and a press shows all of its values.
- Every row is one line high, and nothing is changed in the cells.
