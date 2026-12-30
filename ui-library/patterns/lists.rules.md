# Lists and tables

| People                                         | Use                            |
| ---------------------------------------------- | ------------------------------ |
| Compare many things by the same facts          | `table`                        |
| Edit or copy cells in thousands of rows        | `data-grid`                    |
| Read figures with subtotals                    | `report-table`                 |
| Decide one thing after the other               | `queue`                        |
| Look at pictures or things known by their look | `card-grid`                    |
| Move work through stages                       | `board`                        |
| Change many rows at once                       | `bulk-bar`, then `bulk-result` |

## Data

The app passes the data, so these are yours:

- Sort, filter and count the whole list, never only the page on screen.
- A new filter, order or page size starts at the first page.
- An action touches only what is in view. A filter takes hidden rows out of the choice until it is gone. "Choose all 148" is the exception. It says the number before the press, stays through pages and sorting, and ends with a new filter.
- After an action on many rows, count both: "38 sent, 2 not". Name the failed ones, and try only those again.
- Old rows stay until the new ones are there.
- Give a long `table` the prop `sticks`, so its head stays in view, or `tall` when it is also wide.
- Rows show the deciding value. A row with a hole in the middle has room for one more fact.

## Working through a list

- A decision that is final opens the next item.
- A change that is not final, such as an owner or a status, keeps the item open and in its place until the person leaves it.

## A panel beside a list

A detail that opens shows more than its row: the parts, what belongs to it with links, what happened to it. When there is no more, don't make it open.

A `drawer` with `beside` needs the page in `app-frame`. That makes room, so the drawer covers no column.
