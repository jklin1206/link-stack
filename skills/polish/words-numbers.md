# Words, numbers, dates, type

The rules are under "Numbers, dates and words" in `~/.link-stack/ui-library/rules/behavior.md`, and `src/ui/format.ts` there writes numbers and dates. Read this to write copy, or when a value or a date is wrong.

## Words

| Moment | Write |
| --- | --- |
| Something goes for good | Title: "Delete “Q4 roadmap”?" Body: what goes with it, for whom, "You can’t undo this." Never "Are you sure?" |
| Something failed | "Your card was declined. Try another card." A code goes on a second, quiet line |
| A field is wrong | What is needed, with an example: "Enter the full address, like mira@acme.com" |
| Nothing yet | What goes here, why it helps, and the button that makes the first one |
| Nothing found | What did not match, and "Clear filters" |

- **The first two words carry the line.** Cut "In order to", "Please note", "There are", "simply" and "just".
- **One thing has one name** in every screen and mail. Delete is gone for good, remove takes it out of something, archive hides it.
- Never show `error.message`, a status code or `null`. Map the known causes, and have one plain sentence for the rest.
- A placeholder is an example, never the label.
- Build a sentence whole, never from pieces: word order changes per language.

`ux-writing.json` (`terms`, `names`, `ignore`) and `ui-casing.json` (`default`, `roles`, `names`) in the root of an app tell the checkers its words and names.

## Numbers

- **One locale and one time zone per request**, the same on the server and in the browser. Else the text changes after the page loads.
- **The currency belongs to the amount, never to the locale.** Keep money in whole cents. Do not add up different currencies.
- A tile or an axis shows 3 digits, such as $1.2M, with the exact value one step away. A table has one number of decimals per column. Copy and export give the raw value.
- Progress rounds down: 99.96% is not 100%.
- `?? 0` before a formatter turns "we do not know" into "nothing". Show a dash.
- Zero gets its own words: "No rows". A list shows two names, then a count: "Ada, Noah and 3 others".

## Dates

- **A day is not a moment.** A due date stays `2026-12-24`. `new Date("2026-12-24")` is midnight in UTC, so it shows as Dec 23 in New York. A meeting is a moment: store UTC, show it in a zone.
- "Today" is counted in the person's zone, never from `toISOString()`.
- Add days and months on the calendar, never as 24 hours. January 31 and one month is February 28.
- Never 03/04. A time that others read has its zone: "3:00 PM GMT+3".

## Type

- `tabular-nums` where numbers are compared or change in place.
- `text-wrap: balance` for titles, `pretty` for paragraphs. Never `<br>` to repair a line.
- A no-break space between a number and its unit, a month and its day.
- Load each weight you use, with `font-synthesis: none`. A false bold shows.
