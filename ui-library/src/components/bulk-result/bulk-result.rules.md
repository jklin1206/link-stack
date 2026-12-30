---
name: Bulk result
summary: What worked and what did not, after an action on many.
find:
  - some rows failed
  - partial success of a bulk action
  - 38 sent and 2 failed
  - retry the failed ones
---

## Use it for

An action on many rows can fail for some of them.

## Don't use it for

All of them worked. Say it in a toast.

Instead: bulk-bar, toast, job-list

## Rules

- It counts both, never only the failure.
- Each failed one has its own reason.
- Try again takes only the failed ones.
- It stays until the person closes it.
