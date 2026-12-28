# Design rules

The one rule file for every screen, in this library and in an app. A client's look sets font, color and corners. An app that must differ writes only its differences, each with its reason, in the `DESIGN.md` in its own root. That file wins over this one.

## Decide with these, in order

| Principle      | Test on the screen                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| Purpose        | Name the one job of the screen. Remove what does not serve it                                        |
| Agency         | Every slip has a way back. Only a step that cannot come back asks first. Nothing traps the person    |
| Responsibility | Say what the app does with data. Show what a step with real consequences will do                     |
| Familiarity    | The same thing looks, behaves and sits the same everywhere. Break a known pattern only with proof    |
| Flexibility    | Keyboard, pointer and touch all work. People can resize and hide panels                              |
| Simplicity     | The most important thing is the most obvious. Simple is not empty: keep the context a decision needs |
| Craft          | You can defend each space, size and duration                                                         |
| Delight        | It comes from the other seven. It is never decoration                                                |

A dense work table keeps its group bands, its surfaces and one clear button color. Taking those out makes it worse, not simpler.

## Scales

Spacing, text and corners come from fixed scales. `test/scale.test.mjs` fails on any other value and names the file, so nobody sets a size by feel.

| Scale   | Steps in px                        | Use                                                            |
| ------- | ---------------------------------- | -------------------------------------------------------------- |
| Spacing | 2 4 6 8 12 16 20 24 32 40 48 64 96 | 2 to 6 only to align an icon or a label                        |
| Text    | 12 13 14 16 20 24 28 32            | 14 is the text of a part. The line is 20                       |
| Corners | 4 6 8 12 16 24                     | A card is 24, a control 12                                     |
| Height  | 28 32 36 40 44 48                  | A control is 36. A row is 48. Under a finger it is at least 44 |

## Distance shows what belongs together

| Between                                                                    | Space                  |
| -------------------------------------------------------------------------- | ---------------------- |
| An icon and its word, a label and its field, a title and its hint          | 4 to 8                 |
| Things of one kind: buttons 8, groups in a toolbar 12, fields and cards 16 | 8 to 16                |
| The sides of a table cell                                                  | 12                     |
| The edge of a card and its content. A dialog has 24                        | 16 to 24               |
| Groups, such as filters and a table, and one pane and the next             | 24                     |
| Sections of a page                                                         | 32 or more             |
| The page and the edge of the window                                        | 16 on a phone, else 24 |

- The space around a group is larger than the space inside it. When two sizes fit, that decides.
- Every row, card and field of one kind has the same space.
- The parent sets the space, with `gap`. A part has no outer margin.
- **A surface makes a screen easier to read.** Use one when two or more kinds of content stand side by side, or when a group has its own title and actions. Use space alone inside a group, and on a page that is one list or one text. A card is not the default container, and a page is not built from identical cards.

## Hierarchy

- One main button in a view. The rest are quiet, or behind the dots.
- The most important thing is at the top left. Order the rest by importance, and indent what belongs to the item above.
- Text lines up on the left, an icon in the middle of its line. Numbers that people compare line up on the right, with equal decimals.
- **Many words of one weight are a fault.** Cut words first. Then set the deciding value apart by size, weight or place, and by color last. Then group. A title and a hint never differ by color only.
- A screen has few vertical lines. The title, the toolbar, the table text and the cards start on the same one, also under an icon.
- An inner corner is the outer corner less the space between them.
- Three lines or more need the full line height. Large text is tighter, and body text is not.
- A status is said once, in the place where the person acts on it. Color stands for the main action, the current place and a status, and for nothing else.

## Widths

| The part has | Then                                                            |
| ------------ | --------------------------------------------------------------- |
| Under 520    | Rows use two lines. Columns marked `extra` go away              |
| Under 900    | The side menu goes behind a button. The agent gets its own view |
| 900 and more | Menu, page and agent stand side by side                         |

A part looks at its own width, not at the window. Every function exists at every width. Only what is in view at once changes.

- A page of lists or figures fills its room up to 1280, in the middle. Reading, settings and long forms are 900 at most. Boards, maps and wide tables take the full window.
- A line of text has 40 to 60 characters, and never more than 75.
- Divide a page by two: halves, then quarters, with 16 between them. Thirds are for three equal things.
- A side panel is 360 to 400. From 1600, a page of lists or figures goes past 1280 and shows more side by side, such as the open record, a second group or more columns: fewer levels, fewer dialogs. Never the same content stretched.
- **Dead space is a fault.** Space is right when it parts two groups or keeps a line readable. It is dead when the sides are empty while content waits below or behind a press, or when a row has a hole between its name and its end. Bring that content or more facts of the row into it. With nothing to bring, make the rows narrower. Larger type, stretching and decoration do not fill it.

### On a phone

- Nothing that a person compares is outside the view. A table becomes rows with a name, the deciding value and one line of facts, each with its label when it is not plain. Nothing is dropped without a way to see it.
- A row of tabs, chips or tools that does not fit fades at the edge where more is, shows no half word at its start, and brings the chosen one into view. With four or fewer, use a grid that fits.
- An icon alone is only for what everyone knows: back, close, search, more. The rest has a word.
- What people come for is at the top, history below. Several long sections get tabs or links at the top.
- An address or a number breaks at the @, the dot or the dash, never inside a word.

### A panel beside a list

A detail that opens shows more than its row: the parts, what belongs to it with links, what happened to it. When there is no more, do not make it open.

## Character

Calm is the floor, not the aim. A product should be known with its name covered. Decide these before the first screen, and write them down:

1. **One idea from its own trade** that no other product would have, and one place where it is large: how a baker's oven fills, how a tide moves a harbor's berths, how a wine ages in its rack. It shows real data, and it does a job.
2. **A mark** drawn for it, in the same strokes as its icons. Never the first letter in a square.
3. **A typeface with a voice** for titles and large figures, beside a plain one for work. One accent that belongs to the trade.
4. **Pictures of its own things** where people meet it for the first time, where a list is empty and where a job is done: drawn in its colors, small, from its trade. No stock scenes, no robots, no blobs.
5. **Words** that a person in that trade would say.

One strong idea in a quiet page. When everything has character, nothing has.

## Look

The look without a client's own: black ink on white, soft greys, and one near-black main button. In the dark, that button is near white. Blue is for links and the focus, and other colors carry a status or a chart. `src/ui/base.css` holds the full set, and wins where this table differs.

| Variable                         | Light                | Dark                 | Where                                         |
| -------------------------------- | -------------------- | -------------------- | --------------------------------------------- |
| `--part-page`                    | `#fff`               | `#0f1012`            | The page                                      |
| `--part-side`                    | `#f7f7f9`            | `#16171a`            | The side menu                                 |
| `--part-face`                    | `#fff`               | `#1f2024`            | Cards, menus, dialogs                         |
| `--part-soft`                    | `#f0f0f3`            | `#303137`            | Hover, search field, notice                   |
| `--part-ink`                     | `#1c1c1f`            | `#f3f3f5`            | Text                                          |
| `--part-mute`                    | `#6b6b73`            | `#a5a6b0`            | Hints, labels, icons                          |
| `--part-accent`                  | `#1c1c1f`            | `#f3f3f5`            | Main button, chosen day or filter, ticked box |
| `--part-link`, `--part-focus`    | `#2159d6`, `#2159d6` | `#8fb2ff`, `#8fb2ff` | Links, focus ring                             |
| `--part-ok`, `--part-ok-ink`     | `#def5e6`, `#17703f` | `#163b27`, `#86dfa9` | Done: ground, text                            |
| `--part-you`, `--part-you-ink`   | `#fff0d6`, `#865000` | `#453010`, `#ffd28a` | Waits for the person                          |
| `--part-busy`, `--part-busy-ink` | `#e3edff`, `#2159d6` | `#1e3260`, `#a9c4ff` | The agent works                               |
| `--part-bad`, `--part-bad-ink`   | `#ffe6e3`, `#b3261a` | `#4c1f1d`, `#ffb0a8` | Failed                                        |

- **Font**: the system font (`--part-font`). Text is 400, buttons and names 500, titles and totals 600.
- **Lift**: a card rests on a faint shadow (`--part-rest`). Menus, dialogs and messages float on a deep one (`--part-shadow`). In the dark, a card is also lighter than the page.
- **A client's look** (`clientLook`) sets the accent, and links, focus and single-color charts follow it. It can also set the font, the corners and a tint for the greys. Page, cards and status colors stay.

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

## Motion

`motion.ts` holds it: `glideRows` for rows that change place, `fadeOut` for a row that leaves, `growFromPress` for a box that opens. Use these before you write a new one.

- One thing moves at a time. When rows change place, nothing else in view does.
- What a hand holds follows it 1 to 1, from the point it took. Only the rest glides. Nothing bounces, unless a flick caused it.
- Every motion can be stopped by the next action, and goes on from where it is on screen. Nothing waits for a motion to end.
- A press shows when the finger goes down, in 0.1 s, and lets go in 0.2 s. A box opens in up to 0.2 s and closes faster.
- Motion says where a thing came from or went. A menu grows from its button, and a thing leaves the way it came. When it says nothing, leave it out.
- What a key starts is at once. What people do all day stays under 300 ms.

## Numbers, dates and words

`format.ts` writes them all: money, percent, change, bytes, duration, dates, plural and lists. Use it, and never `toLocaleString` by hand.

- A missing value is a dash. It is never 0, and it sorts last both ways.
- A number too small to show says so: under 0.1%, not 0%.
- A loss has a real minus sign, and a word or an arrow, not only a color.
- A name that is too long loses its middle, because the end tells two files apart. Text in a sentence loses its end.
- A range writes the shared part once: Jan 6 – 20, 2027.
- A person can type a date in their own words. The part says back what it understood, before it takes it. A date without a year is the next one, or the last one where only past days count.
- Only the first word of a label has a capital. A button is a verb and its thing: Send order, never OK or Yes.

## Behavior

- **Nothing typed is lost.** A press outside never closes a box with typed text, and nothing closes one while it saves.
- **Three sizes of delete.** It can come back: do it, and offer Undo. It cannot: ask, with the focus on Cancel. Many people lose something: the person types its name.
- **Undo waits for the person.** Its message stays while they are at that place, and the record itself keeps a way back where it can.
- **An action touches only what is in view.** A filter takes hidden rows out of the choice until it is gone. "Choose all 148" is the one exception, and it says the number before the press.
- **Say why, and what next.** A problem sits next to its cause. "Order not found", never "we", "oops", "please" or "sorry". When the cause is not known, say that.
- **A menu** shows an action that does not fit now as pale, so people learn it exists. A right-click menu leaves it out.
- **A button that is off says why.** Give it `reason`. It still takes the focus, and a hover or a press shows the reason. `disabled` is only for a reason that is plain from the screen.
- **Settings of the person win**: reduced motion, less transparency, high contrast, light and dark, columns and the height of a row.
- **At most** 5 radio buttons, 6 tabs, 7 segments, 3 actions in a bar, 3 groups in a menu, and one submenu deep.

### Lists

- Sort, filter and count the whole list, never only the page on screen.
- A new filter, order or page size starts at the first page.
- "Choose all 148" stays through pages and sorting. A new filter ends it.
- After an action on many rows, count both: "38 sent, 2 not". Name the failed ones, and try only those again.
- The head and the first column stay in view. A shadow shows that more is under them, and only then.
- New data does not empty a table. The old rows stay, with a line at the top, until the new ones are there.
- A press on a row opens it, except when the person chose text in it.

### Messages

- A message names the thing it is about: "Loaf order 18 packed", never "Packed".
- Say it first where the person looks: the row changes, the button says Saved. A message is for a result that left the view, or for a way back.
- It never covers the thing it is about, a title, a main button or the next choice, and it never pushes the page. `Toaster` keeps clear of whatever has `data-part-clear`.
- It belongs to its place. When the person opens another record or page, it goes. One with a way back stays until then, and at least 10 seconds.
- Three at most are in view, the newest in front. A newer message about the same thing takes the place of the older one. The same message twice is one with a count.
- One that is about work changes from "Saving" to "Saved" in place.

### Going from one place to the next

- No blank frame. The old view stays until the new one is ready, then they change in one short step. After 300 ms of waiting a line at the top says so. A shape of the content comes only when nothing was there before.
- On a phone, a record opens from the right and goes back to the right. Beside a list, only the content fades.
- Going back brings the same row, scroll, page, order and filters.
- What comes later has its room from the start: a price, a count, a note under a field. A dialog does not change its height under the pointer.

### Working through a list

- A decision that is final opens the next item with the focus on its title, and no button takes a press for the first 400 ms.
- A change that is not final, such as an owner or a status, keeps the item open and in its place until the person leaves it.
- When a person chooses many rows, a press anywhere on a row chooses it.

### Steps that reach other people

- A step that sends, publishes, charges or cannot come back shows what will happen before it happens: to whom, how many, how much, and the words they will read. The button repeats it: "Release 3 berths".
- The button of a step that destroys is red, and never looks like the one that agrees.
- The page counts first. The button waits until the amount is there.

### Answers of the agent

- The talk has one settled look: a soft bubble for the person, a card for the answer, a card for the message box. New things in it, such as tool calls and files, take that look.
- Text shows as it arrives. It does not fade in, and nothing paces it.
- Stop is a button of its own beside Send while the agent works. Escape stops too. What was written stays.
- The view follows the newest line until the person scrolls up. Then it stays. Nothing floats over the talk.

### Forms

- The button that sends stays on. A press shows every problem at once, and moves the focus to the list at the top.
- Mark the few fields that are optional.
- **Read-only** is a value to read and copy. **Pale** is an action that does not fit now. **Gone** is what this person may never do.
- A switch works at once. Checkboxes wait for Save.
- What the agent filled in has a mark, a reason and a way back. The mark goes away when the person types.

- A field that holds a suggestion chooses its text on focus, so the first key replaces it.
- A value that came from somewhere else, such as a filter, says so beside the field.
- A problem goes away the moment it is solved, also from the list at the top.
- When something cannot be checked because a part is missing, say that.

### Time

- A busy mark shows after 0.15 s, so a quick answer does not flicker.
- Waiting on a page: nothing under 1 second, a spinner to 3 seconds, then words or a bar. A bar never goes back.
- "5 minutes ago" for a week, then the date, with the month as a word. The full time is always one step away.

## Everyone can use it

The parts do most of this. Check it in every screen you put together, and in every part you write.

- **Native first.** A button acts, a link goes somewhere. Never a click on a `div`. A wrong `role` is worse than none. A row of choices that stays on the page is a radio group, never a listbox.
- **Every control has a name.** A field has a `label`, and a placeholder is not one. An icon button has an `aria-label`. Where a word is in view, the name holds that word.
- **The keyboard does everything.** Tab goes from part to part, arrows move inside one, Escape closes the newest layer. The order follows the page, so no `tabindex` above 0. A drag also has a button or a menu that does the same.
- **More than color, more than hover.** A state has a word or a shape too. What shows on hover also opens with a press and with the keyboard. A chart says its highest and last value to a screen reader.
- **The focus is always in view,** with a contrast of 3 against what is next to it, and never behind a bar that sticks. When a button goes away, the next one in its part takes the focus. `keyboard.ts` does this for every part.
- **A layer takes the focus and gives it back.** The page behind a dialog is `inert`. When it closes, the focus goes to what opened it. A new page puts it on the title, and changes `document.title`. A focus given back changes nothing: a refused tab or choice is not asked for again.
- **Changes are said once.** `role="status"` for a result, in a region that was there before its text. `role="alert"` only for an urgent problem that has no field. A wrong field has `aria-invalid` and points to its message.
- **Large enough.** A target is 24 by 24 at least, and 44 under a finger. A small thing gets unseen room around it there, and is not drawn larger. Two targets never overlap.
- **Contrast**, in light and dark: 4.5 for text, 3 for text from 24 px and for a picture or mark that carries meaning.
- **It survives zoom.** Text at 200%, and a page 320 px wide without scrolling sideways. Only a table, a map or code scrolls in its own box. Never block zoom.
- **Pictures say their purpose.** `alt=""` when it is decoration, the action when it is a button, else what it means.
- **The page has a shape**: one `main`, titles in order, and a link that skips the menu.
- **Nothing needed is on a timer.** What moves by itself for more than 5 seconds has a pause.

## Where two good rules disagree

| Question                                   | This library                             | Because                                                                                           |
| ------------------------------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Rows, charts and boxes move how long?      | Under 300 ms, not 400 to 600             | People do these things all day. A slow motion is nice once                                        |
| Does Undo go away by itself?               | Only when the person goes somewhere else | A person who looked away must still get the row back, and a message about another record misleads |
| Does the focus ring glide?                 | No, keyboard actions are at once         | The ring must already be there when the next key comes                                            |
| Is Send pale until a form is right?        | No, it stays on                          | A press shows what is missing. `reason` is for an action that does not fit now                    |
| Do bars grow when a chart first shows?     | No, only when the data changes           | Growth at first says nothing, and delays reading                                                  |
| Does a row that leaves a table fade?       | No, the others close the gap             | A table row cannot leave its columns without a copy of it. In a list, it does fade                |
| Soft edges, or edges with a contrast of 3? | Soft, with a label                       | A dark frame around everything hides what matters. High contrast brings the line back             |

## Before you finish

1. In the library, run `npm run check`. In an app, run the page check of the `design` skill.
2. Look at it in light and dark, at 390, 768, 1280, 1600 and 1920 wide.
3. Check in this order: what do I see first, is there a block of words of one weight, can I tell the groups apart at a glance, does it line up, is any space dead, at 1920 too, does it still work with long text.
4. Use it with a pointer, with only the keyboard, and with reduced motion.
5. Hold each screen against the first table.
