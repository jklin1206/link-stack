---
name: Agent field
summary: A field that the agent filled in, with its reason.
find:
  - ai filled in this form field
  - autofill from a document
  - extracted value with its source
  - review fields read from an invoice
  - confidence of an extracted value
---

## Use it for

The agent completes a form that a person checks and sends.

## Don't use it for

It fills in many rows. Use the agent table.

Instead: agent-table, changes, text-field

## Rules

- The mark goes away as soon as the person types. The value is then theirs.
- It says where the value comes from, in facts.
- Undo puts back what was there.
- It says so when it is not certain.
