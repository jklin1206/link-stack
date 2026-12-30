---
name: Confirm dialog
summary: Asks before a step that cannot be undone.
find:
  - are you sure you want to delete
  - confirm a payment
  - warn before something permanent
  - type the name to delete
  - delete something for good
---

## Use it for

The step deletes, pays or tells other people.

## Don't use it for

It can be undone. Do it, and offer Undo in a toast.

Instead: toast, dialog

## Rules

- The title is the question with the real name in it.
- The button repeats the verb. Never "OK".
- A press outside does not close it.
- Type the name only when many people or much data are lost.
- Before it sends or charges, `summary` shows to whom, how many and how much.
- While a number is counted, set `ready={false}` and say why in `reason`.
