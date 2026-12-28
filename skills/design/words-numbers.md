# Words, numbers, dates, type

`rules/behavior.md` in the library has the short rules. `format.ts` in the library writes money, percent, bytes, durations, dates, plurals and lists. Read this to write copy, or when a value, a date or a line of text looks wrong.

## Words

| Moment | Write | At most |
| --- | --- | --- |
| Button, menu item | The verb and its thing: "Save changes". Cancel, Close, Done, Next and Back may stand alone | 4 words |
| Link | Where it goes: "Read the billing guide" | |
| Something goes for good | Title: "Delete “Q4 roadmap”?" Body: what goes with it, for whom, "You can’t undo this." The button repeats the verb. Never "Are you sure?" | Title 8 words, body 2 sentences |
| Something failed | What happened, then how to repair it: "Your card was declined. Try another card." A code goes on a second, quiet line | 2 sentences |
| A field is wrong | What is needed, with an example: "Enter the full address, like mira@acme.com" | 1 sentence |
| Done | The thing, the past verb, the place: "Ada Lin removed from Design". Never "Success!" | 10 words |
| Nothing yet | What goes here, why it helps, and the button that makes the first one | 2 sentences |
| Nothing found | What did not match, and "Clear filters" | 1 sentence |

- **The first two words carry the line.** Cut "In order to", "Please note", "There are".
- **One thing has one name** in every screen and mail. Delete is gone for good, remove takes it out of something, archive hides it.
- Digits for numbers: "3 invites pending".
- Never show `error.message`, a status code or `null` as the message. Map the known causes, and have one plain sentence for the rest.
- No blame ("invalid", "you must"), no jokes in an error, no "simply" or "just". Say select, not click.
- A placeholder is an example, never the label or the instruction.
- Build a sentence with one message and its placeholders, never from pieces: word order changes per language.
- **Capitals.** Sentence case for every label. Names keep theirs. Small tags in capitals get them from CSS, not from the text. Never `text-transform: capitalize`. When the app has another written rule, follow that one, and when its texts disagree, say so.

`ux-writing.json` (`terms`, `names`, `ignore`) and `ui-casing.json` (`default`, `roles`, `names`) in the root of an app tell the checkers its words and names. Fix only the source language.

## Numbers

- **One locale and one time zone per request**, the same on the server and in the browser. `toLocaleString()` without them changes the text after the page loads.
- **The currency belongs to the amount, never to the locale.** Its decimals come from the currency: the yen has none. Keep money in whole cents. Do not add up different currencies.

| Place | Precision |
| --- | --- |
| Tile, badge, axis | 3 digits and 1 decimal at most: $1.2M. The exact value one step away |
| Table | One number of decimals for the column, the unit in the heading |
| Detail, confirmation | Everything there is |
| Export, address, file | Machine form: `1234567.891`, `2026-12-20T10:00:00Z` |

- A percent comes from the ratio, with 1 decimal at most. A change has its sign, except zero. Progress rounds down: 99.96% is not 100%.
- Never more precision than the data has.
- Plurals come from `Intl.PluralRules`. Zero gets its own words: "No rows".
- Bytes count in thousands. A duration shows its two largest units: 1m 24s.
- A list shows two names, then a count: "Ada, Noah and 3 others". Never "and 1 other".
- Unknown is a dash with a text for screen readers. `?? 0` before a formatter turns "we do not know" into "nothing".
- Copy and export give the raw value. Sort by it too.

## Dates

- **A day is not a moment.** A due date or birthday stays `2026-12-24`. `new Date("2026-12-24")` is midnight in UTC, so it shows as Dec 23 in New York. A meeting is a moment: store UTC, show it in a zone.
- "Today" is counted in the person's zone, never from `toISOString()`.
- Add days and months on the calendar, never as 24 hours. January 31 and one month is February 28.
- Never 03/04. The month is a word, and the year shows when it is not this year. A time that others read has its zone: "3:00 PM GMT+3".
- **A field takes words**: tomorrow, fri 3pm, dec 24, in 2 weeks, last 7 days. It says back what it understood while the person types, keeps the last answer while a word is half typed, and complains only after they leave. "3/4" is read in their order, and the answer says "Mar 4".
- Plans lean to the future, and filters and logs to the past. Ready ranges for data end today.
- A range shows itself before the second press, says its length ("19 days"), and Escape brings back the old one. The calendar keeps six weeks of height.
- A relative time changes when it stops being true, from one timer, and has the full date in `<time datetime>`.

## Type

- Type the real marks: “ ” ’ … – (ranges) − (minus) ×. Code keeps what was typed.
- A no-break space between a number and its unit, a month and its day, a time and AM.
- `text-wrap: balance` for titles, `pretty` for paragraphs. Never `<br>` to repair a line.
- `tabular-nums` where numbers are compared or change in place. A single large figure and running text stay proportional.
- Capitals get letter spacing of about 0.06em. Codes that people read aloud get a slashed zero.
- `font-synthesis: none`, and load each weight you use. A false bold or italic shows.
- `hyphens` only in narrow long text, with `lang` set. Never in titles, buttons or labels.
- Files, paths and ids lose their middle, at a word boundary, and keep the ending: `q4-revenue-by…approved.csv`. Measure the width, do not count letters.
