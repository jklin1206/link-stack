# Words, numbers and dates

`format` writes money, percent, change, bytes, duration, dates, plurals and lists. Use it, never `toLocaleString`.

- Only the first word of a label has a capital.
- A button is a verb and its thing: "Send order", never "OK" or "Yes". Cancel, Close, Done, Next and Back may stand alone.
- A problem says what happened and what to do next, beside its cause: "Order not found". Never "we", "oops", "please" or "sorry". When the cause is not known, say that.
- A missing value is a dash. It is never 0, and it sorts last both ways.
- A number too small to show says so: "under 0.1%", not "0%".
- A loss has a real minus sign, and a word or an arrow, not only a color.
- "5 minutes ago" for a week, then the date, with the month as a word. `time-ago` does this, and has the full time one step away.
- A range writes the shared part once: Jan 6 – 20, 2027.
- A name that is too long loses its middle, because the end tells two files apart: `shortenMiddle`. Text in a sentence loses its end.
