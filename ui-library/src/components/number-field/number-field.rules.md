---
name: Number field
summary: A count or an amount, with buttons to step it.
find:
  - enter a quantity
  - amount of money, price or budget input
  - increase or decrease a number
  - stepper for quantity
---

## Use it for

The number is counted, and people change it by a little.

## Don't use it for

It is an id or a phone number. Use a text field.

Instead: text-field, slider

## Rules

- Arrow keys step it. Shift steps by ten.
- It shows the currency or unit, and still takes a plain number.
- `step` is how far a button goes. Any amount between `min` and `max` can be typed and sent.
- In a dense row, `buttons={false}` leaves out the step buttons.
