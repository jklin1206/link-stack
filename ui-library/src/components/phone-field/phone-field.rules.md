---
name: Phone field
summary: A phone number from any country, kept in one form.
find:
  - phone number with country code
  - international telephone input
  - mobile number of a customer
  - choose the country of a phone number
---

## Use it for

People call or text the number, or it comes from more than one country.

## Don't use it for

It is a code from a message. Use a code field.

Instead: text-field, code-field

## Rules

- A pasted number that starts with + or 00 sets the country.
- The spaces and brackets come by themselves, and the value has none.
- The app gets the whole number, such as +442079460958.
- Check it with `isPhone` when the person sends the form, not while they type.
