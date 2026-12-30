---
name: Line items
summary: Lines with a quantity and a price, and their total.
find:
  - edit order lines
  - quote editor
  - invoice items with quantity and price
  - editable table rows
  - add products to an order
  - invoice lines with tax per line
  - reorder lines
---

## Use it for

People write an order, a quote or an invoice.

## Don't use it for

The lines only show. Use the table.

Instead: table, agent-table, form-screen

## Rules

- Enter goes to the line below, and adds one at the end.
- The total follows each key.
- A removed line comes back with Undo.
- The app counts tax and the final total. This part only adds up the lines.
- Quantities take decimals, such as 7.5 hours.
- `taxRates` adds a rate per line, `saved` adds things sold often, `reorder` adds the grip. Leave out what the form does not need.
