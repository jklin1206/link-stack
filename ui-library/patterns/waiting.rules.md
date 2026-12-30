# Waiting

| Waiting for                             | Shows                                                                  |
| --------------------------------------- | ---------------------------------------------------------------------- |
| A button or a field that works          | A busy mark in it after 0.15 s, so a quick answer does not flicker     |
| The next page, or new data for a list   | The old one stays. After 0.3 s, a line at the top                      |
| A page or part with nothing to show yet | Nothing for 1 s, then `skeleton`. After 3 s, words or a `progress-bar` |
| Work that goes on after people leave    | `toast.during`, or its row in `job-list`                               |

- Pass a callback that saves as a promise. The part shows the wait, blocks a second press and offers a retry.
- What comes later has its room from the start: a price, a count, a note under a field.
- A bar never goes back.
- Text of the agent shows as it arrives. Nothing paces it.
