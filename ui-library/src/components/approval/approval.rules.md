---
name: Approval
summary: One yes or no, with the facts that decide it.
find:
  - human in the loop
  - allow or deny an agent action
  - approve a payment request
  - authorize a purchase
  - review a proposed change before it runs
  - edit the values then approve
  - reject with a reason
---

## Use it for

The agent wants to pay, send or delete.

## Don't use it for

It can be undone. Do it, then offer Undo.

Instead: question, confirm-dialog, review-screen

## Rules

- The title says what happens on yes, with the amount and the name.
- Show what changes as before and after. Three to five rows, and no more.
- Give `fields` for values a person may correct, with `validate`.
- The answer stays in view with who and when. Give `onUndo` only when it can be undone.
