# How it behaves

Part of `../DESIGN.md`. Read it once the page is arranged, before you build what people press, type in, wait for or read in a list.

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

- No blank frame. The old view stays until the new one is ready, then they change in one short step. What a wait shows is under Time.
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

- What a wait shows depends on where it is:

| Waiting for                             | Shows                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------- |
| A button or a field that works          | A busy mark in it after 0.15 s, so a quick answer does not flicker        |
| The next page, or new data for a list   | The old one stays. After 0.3 s, a line at the top                         |
| A page or part with nothing to show yet | Nothing for 1 s, then the shape of the content. After 3 s, words or a bar |

- A bar never goes back.
- "5 minutes ago" for a week, then the date, with the month as a word. The full time is always one step away.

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
- Only the first word of a label has a capital. A button is a verb and its thing: Send order, never OK or Yes. Cancel, Close, Done, Next and Back may stand alone.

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
