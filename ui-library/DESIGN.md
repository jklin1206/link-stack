# Design rules

The rules for every screen, in this library and in an app. When two sources differ, the first of these wins:

1. `DESIGN.md` in the root of the app. It holds only its differences, each with its reason.
2. The look of the client. A skill for that client wins wherever it differs, also on spacing, sizes and page color.
3. This file and `rules/`.

Read this file for every screen, and these when they fit:

| Read                                       | When                                                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| [`rules/behavior.md`](rules/behavior.md)   | You build what people press, type in, wait for or read in a list. Forms, messages, delete and undo, motion, numbers, the agent |
| [`rules/access.md`](rules/access.md)       | You write a part, or check a screen                                                                                            |
| [`rules/character.md`](rules/character.md) | A new product, or one without a look of its own                                                                                |

## Decide with these, in order

| Principle      | Test on the screen                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| Purpose        | Name the jobs people come for. Each thing on the screen serves one. Remove what serves none          |
| Agency         | Every slip has a way back. Only a step that cannot come back asks first. Nothing traps the person    |
| Responsibility | Say what the app does with data. Show what a step with real consequences will do                     |
| Familiarity    | The same thing looks, behaves and sits the same everywhere. Break a known pattern only with proof    |
| Flexibility    | Keyboard, pointer and touch all work. People can resize and hide panels                              |
| Simplicity     | The most important thing is the most obvious. Simple is not empty: keep the context a decision needs |
| Craft          | You can defend each space, size and duration                                                         |
| Delight        | It comes from the other seven. It is never decoration                                                |

A dense work table keeps its group bands, its surfaces and one clear button color. Taking those out makes it worse, not simpler.

## Arrange the page

Do this before you choose a part. A page can have one job or several. Both are right, and they are arranged differently.

1. **List the jobs**: each thing people come to do or to find out. Cut the facts that serve none of them.
2. **Decide which jobs share this page.** Ask of each: do people need it in the same moment as the first job, so that they would else go back and forth?

| The job is                                  | It goes                                                                                                   |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Needed in the same moment                   | On this page                                                                                              |
| About the same thing, but in another moment | In a tab of that thing. When its state changes what people do now, one line of it stays here and opens it |
| About another thing, or for another person  | On its own page, with a link                                                                              |

A tab with a clear name does not hide a job. Room that is left is never a reason to bring one back. More than six groups on a page means that you skipped this step. When the user said what goes on the page, build that, and say what you would move.

3. **Rank the jobs of the page.** The first one is seen first and gets the most room. Jobs that people do together stand side by side, such as the order and the customer they talk to.
4. **Give each job the shape of its content.**

| It holds                                | Shape                                                               |
| --------------------------------------- | ------------------------------------------------------------------- |
| What needs an answer now                | At the top, apart from the rest, each with its facts and its button |
| Many things of one kind, to compare     | A table with columns                                                |
| How much, and how it changes            | A few large figures, a chart                                        |
| What is true of this one thing          | Pairs of label and value, in a narrow column                        |
| What happened, or was said              | A feed with the time, and its box to write in                       |
| A few things that people choose between | Cards beside each other                                             |

5. **Show where each group begins and ends.**

| The page has                                                  | Separate with                                                                                     |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| One list, one text or one form                                | Space. No card, except the one a part brings                                                      |
| Two or three groups of the same kind, read from top to bottom | A title and 32 of space, or a card for each                                                       |
| Several jobs, or different kinds of content                   | A card for each group, on a tinted page: `--part-page: var(--part-side)` on the frame of the page |

A card is the class `part-panel`: `<section className="part-panel">`, with 16 to 24 inside. Its title is at the top left, and its own action at the top right. Use as many as there are groups. They are as large as their job matters, so they are rarely all the same. No card in a card, none around one fact, and none around each row of a list: the whole list is the group. A note, a message or a field with its own box is content, not a card. Many parts, such as `Table`, `Queue` and the charts, have `part-panel` in their code: they are already the card, so put none around them.

6. **One of each kind of control bar.** A page has one side menu, and each list has one line that filters. They never stack, on the page or inside a card, also when they come from two parts of the library: take one out of the copied code. A list that fits in view needs no filter. Under 600 the line may break in two.

| You are about to add                         | Do instead                                                                                                           |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| A second side menu beside the first          | Tabs under the title, or the second level opens inside the first menu. A list that people work through is not a menu |
| Tabs, then chips, then a filter bar          | One line: the views at the left, one Filter button and the search at the right                                       |
| A switch over a list that has its own filter | Keep the one people use. The other goes in the menu of the list, or away                                             |

7. **Columns end together.** Side by side, the last cards end on the same line, at every width. In this order, until they are within 48:
   - Move a group: a small one from the long column goes under the short one.
   - Shorten the list that grows, such as notes or history, to what fits beside its neighbor, with the rest behind "Show older".
   - Start a new row, so that a group over the full width closes both columns.
   - Let a chart or a list with more to show take the rest of the height.

   Then stretch the shorter last card by what is left, so the ends are exact. Never stretch one by more than 48 that has nothing to put there.

8. **Look at it from far away**, before you polish. In a small screenshot, count the groups and point at the first job. These are faults:

| You see                                                                       | Do                                                           |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------ |
| One long column of groups at 1280 or wider, though they do not need the width | Put side by side what people use together                    |
| Groups that all look like the same list of rows                               | Go back to 4: they hold different things                     |
| Several jobs, and titles are the only thing that parts them                   | Go back to 5: give them surfaces                             |
| A grid of equal boxes, and none is first                                      | Go back to 3: make the first job larger, and join small ones |
| One column goes on while the page beside it is empty                          | Go back to 7                                                 |
| Two menus, or two rows of tabs and filters                                    | Go back to 6                                                 |

## Scales

Spacing, text and corners come from fixed scales. `test/scale.test.mjs` fails on any other value and names the file, so nobody sets a size by feel.

| Scale   | Steps in px                        | Use                                                            |
| ------- | ---------------------------------- | -------------------------------------------------------------- |
| Spacing | 2 4 6 8 12 16 20 24 32 40 48 64 96 | 2 to 6 only to align an icon or a label                        |
| Text    | 12 13 14 16 20 24 28 32            | 14 is the text of a part. The line is 20                       |
| Corners | 4 6 8 12 16 24                     | A card is 24, a control 12                                     |
| Height  | 28 32 36 40 44 48                  | A control is 36. A row is 48. Under a finger it is at least 44 |

## Distance shows what belongs together

| Between                                                           | Space                  |
| ----------------------------------------------------------------- | ---------------------- |
| An icon and its word, a label and its field, a title and its hint | 4 to 8                 |
| Things of one kind: buttons 8, groups in a toolbar 12, fields 16  | 8 to 16                |
| The sides of a table cell                                         | 12                     |
| The edge of a card and its content. A dialog has 24               | 16 to 24               |
| Cards, beside and under each other. Their edge parts them         | 16                     |
| Groups without a card, such as filters and a table                | 24                     |
| Sections without a card, each with a title                        | 32 or more             |
| The page and the edge of the window                               | 16 on a phone, else 24 |

- Without a card, the space around a group is larger than the space inside it. When two sizes fit, that decides.
- Every row, card and field of one kind has the same space.
- The parent sets the space, with `gap`. A part has no outer margin.

## Hierarchy

- One main action in a view. The same button in each row of a queue counts as one. The rest are quiet, or behind the dots.
- The most important thing is at the top left. Order the rest by importance, and indent what belongs to the item above.
- Text lines up on the left, an icon in the middle of its line. Numbers that people compare line up on the right, with equal decimals.
- **Many words of one weight are a fault.** Cut words first. Then set the deciding value apart by size, weight or place, and by color last. Then group. A title and a hint never differ by color only.
- A screen has few vertical lines. The title, the toolbar, the table text and the cards start on the same one, also under an icon.
- An inner corner is the outer corner less the space between them.
- Three lines or more need the full line height. Large text is tighter, and body text is not.
- A control is on the page once. A fact is there once too, except when the page raises it at the top as a thing to answer, and its list shows it as well.
- Color stands for the main action, the current place, a status and the data of a chart, and for nothing else.

## Widths

| The part has | Then                                                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Under 520    | Rows use two lines. Columns marked `extra` go away                                                                                 |
| Under 900    | The side menu goes behind a button. On a phone, up to four places and More may be a bar at the bottom. The agent gets its own view |
| 900 and more | Menu, page and agent stand side by side                                                                                            |

A part looks at its own width, not at the window. Every function exists at every width. Only what is in view at once changes.

| The page holds                        | How wide                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Only reading, settings or a long form | 900 at most                                                                                       |
| Lists, figures, or several jobs       | All the room up to 1280, in the middle. In a window from 1600, up to 1872, with more side by side |
| A board, a map or a wide table        | The full window                                                                                   |

- More side by side means a column more: the open record, a second group. Add it at the width where each column still shows its content uncut. Never the same content stretched.
- Two columns are halves, or a wide one and a side one of 360 to 400. Three come only with the room for them, or for three equal things.
- A line of text has 40 to 60 characters, and never more than 75, on a wide page too.
- **Dead space is a fault.** Space is right when it parts two groups or keeps a line readable. It is dead when one side is empty while a group of this page waits further down, or when a row has a hole between its name and its end. Move that group up, or show more facts of the row. With nothing of this page to bring, make the rows or the page narrower. Do not fill it with larger type, decoration or a job that belongs in a tab.

### On a phone

- Nothing that a person compares is outside the view. A table becomes rows with a name, the deciding value and one line of facts, each with its label when it is not plain. Nothing is dropped without a way to see it.
- A row of tabs, chips or tools that does not fit fades at the edge where more is, shows no half word at its start, and brings the chosen one into view. With four or fewer, use a grid that fits.
- An icon alone is only for what everyone knows: back, close, search, more. The rest has a word.
- What people come for is at the top, history below. Links at the top lead to long groups further down.
- An address or a number breaks at the @, the dot or the dash, never inside a word.

### A panel beside a list

A detail that opens shows more than its row: the parts, what belongs to it with links, what happened to it. When there is no more, do not make it open.

## Look

The look of a work tool without its own. A client's look or `rules/character.md` changes the font, the accent and the corners through `clientLook`: black ink on white, soft greys, and one near-black main button. In the dark, that button is near white. Blue is for links and the focus, and other colors carry a status or a chart. `src/ui/base.css` holds the full set, and wins where this table differs.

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

- **Font**: the system font (`--part-font`). Text is 400, buttons and names 500, titles and totals 600.
- **Lift**: a card rests on a faint shadow (`--part-rest`). Menus, dialogs and messages float on a deep one (`--part-shadow`). In the dark, a card is also lighter than the page.
- **A client's look** (`clientLook`) sets the accent, and links, focus and single-color charts follow it. It can also set the font, the corners and a tint for the greys. With `clientLook` alone, the page, cards and status colors stay.

## Edges

- A surface stands out by its fill and its shadow. A line around it is a hairline (`--part-hair`). Never a dark frame at rest.
- Fields, choices and buttons have one settled look, and `base.css` and the files of these parts hold it. Do not restyle them, here or in an app. With the focus a field gets a 2 px line in the accent, inside its edge. No halo or glow. A wrong field gets a red line, and no red fill.
- A chosen option in a form keeps its surface, with a 2 px line in the accent and a filled mark. A chosen row in a list gets a pale fill (`--part-chosen`).
- A new control takes its look from the nearest one that is there. It never rests on a new grey fill.
- The side menu stays light and quiet: near the page color, with the current place in a pale fill. A dark or strongly colored menu is a habit, not a choice.
- No colored stripe at the side of a row or a card, no gradient, no card in a card, no label in capitals over a title.
- A picture of a person or a file gets a hairline inside its edge, so a white picture does not melt into the page.
- With high contrast or forced colors, every edge is a full line again. `base.css` does this.
- See-through material is only for bars and panels that float over content, and never one on another. Text on it is darker and a little heavier.

## Before you finish

By eye, on the running page, after the checks have run (`npm run check` in the library, step 5 of the `design` skill in an app):

1. In light and dark, and with long text: does it line up, is any space dead, is there a block of words of one weight?
2. With a pointer, with only the keyboard, and with reduced motion.
3. Against `rules/access.md`, then against "Decide with these, in order".
