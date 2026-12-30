---
name: Toast
file: Toaster
summary: Says that something worked, with the way back.
find:
  - snackbar
  - success message with undo
  - temporary notification
  - message that disappears
  - toast stack
  - loading toast that turns into success
  - promise toast
  - undo after marking done
---

## Use it for

An action is done and can be undone.

## Don't use it for

People must act on it. Use a notice.

Instead: notice, banner, confirm-dialog

## Rules

- One short sentence in the past tense.
- Undo sits in it.
- With Undo it stays until the person closes it or goes to another place. Without, it goes away by itself.
- For work that takes a while use `toast.during`. One message changes from working to done or failed.
- It stays long enough to read, 4 to 10 seconds by its length. A failure stays half as long again, and is announced at once.
- Only the message in front loses time.
- Name the thing: "Order 4021 sent to Harbor Tooling", never "Sent".
- Three show at most, as a stack. The pointer or the focus spreads them out and stops the clock.
- The same message again counts up in place, such as ×2. A newer one with the same `about` takes the older one's place.
- Give `Toaster` a `place`, such as the address. When it changes, the old messages go. One with a way back stays at least 10 seconds.
- It keeps clear of titles, main buttons, bars, sheets and the phone keyboard. Mark anything else with `data-part-clear`.
