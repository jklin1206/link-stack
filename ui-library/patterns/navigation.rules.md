# From one place to the next

| Between                    | Use                        |
| -------------------------- | -------------------------- |
| The main places of the app | `side-menu` in `app-frame` |
| Parts of one thing         | `tabs`                     |
| Saved filters of one list  | `view-tabs`                |
| A row and its detail       | `split-view`, or `drawer`  |
| Steps of one task          | `stepper`                  |
| Levels above this page     | `breadcrumb`               |

- At most 7 segments in a `segmented-control` and 6 `tabs`. More of them become a `select` or a `side-menu`.
- No blank frame. The old view stays until the new one is ready. `swap` does this.
- Going back brings the same row, scroll, page, order and filters.
- On a phone, a record opens from the right and goes back to the right. Beside a list, only the content fades.
- A new page puts the focus on its title, and changes `document.title`.
