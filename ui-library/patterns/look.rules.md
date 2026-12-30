# Colors, surfaces and edges

This is the look of a work tool that has none of its own: black ink on white, soft greys, one near-black main button. A client's look changes it through `clientLook`. See `ui.mjs show look`.

- **Every color comes from a variable.** `ui.mjs check` finds the others. A color that an app needs and the parts do not have gets a name in one place of the app.
- **To change how parts look, set variables** on `PartsProvider` with `clientLook`. Don't write CSS for `.part-*`: the next copy of the part would lose it, and dark mode and high contrast would break.

| Variable                         | Light                | Dark                 | Where                                               |
| -------------------------------- | -------------------- | -------------------- | --------------------------------------------------- |
| `--part-page`                    | `#fff`               | `#0f1012`            | The page. With cards on it, set it to `--part-side` |
| `--part-side`                    | `#f7f7f9`            | `#16171a`            | The side menu                                       |
| `--part-face`                    | `#fff`               | `#1f2024`            | Cards, menus, dialogs                               |
| `--part-soft`                    | `#f0f0f3`            | `#303137`            | Hover, search field, notice                         |
| `--part-ink`                     | `#1c1c1f`            | `#f3f3f5`            | Text                                                |
| `--part-mute`                    | `#6b6b73`            | `#a5a6b0`            | Hints, labels, icons                                |
| `--part-accent`                  | `#1c1c1f`            | `#f3f3f5`            | Main button, chosen day or filter, ticked box       |
| `--part-link`, `--part-focus`    | `#2159d6`, `#2159d6` | `#8fb2ff`, `#8fb2ff` | Links, focus ring                                   |
| `--part-ok`, `--part-ok-ink`     | `#def5e6`, `#17703f` | `#163b27`, `#86dfa9` | Done: ground, text                                  |
| `--part-you`, `--part-you-ink`   | `#fff0d6`, `#865000` | `#453010`, `#ffd28a` | Waits for the person                                |
| `--part-busy`, `--part-busy-ink` | `#e3edff`, `#2159d6` | `#1e3260`, `#a9c4ff` | The agent works                                     |
| `--part-bad`, `--part-bad-ink`   | `#ffe6e3`, `#b3261a` | `#4c1f1d`, `#ffb0a8` | Failed                                              |

`src/base/base.css` holds the full set.

- **Text** is 400, buttons and names 500, titles and totals 600.
- **A surface stands out by its fill and a faint shadow** (`--part-rest`). A line around it is a hairline (`--part-hair`), never a dark frame. Only what floats has the deep shadow (`--part-shadow`).
- **What is chosen** in a list has a pale fill (`--part-chosen`).
- **A new control takes its look from the nearest part.** It never rests on a new grey fill.
- **No colored stripe** at the side of a row or a card, and no gradient. Use a `tag` or a `notice` for a state.
- **No label in capitals** over a title. The title is enough.
