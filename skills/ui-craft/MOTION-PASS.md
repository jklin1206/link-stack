# Motion pass

One pass over a screen or app that finds three things: motion to add, motion to fix, motion to remove. Method learned from Emil Kowalski's `find-animation-opportunities` and `improve-animations` (github.com/emilkowalski/skills, MIT).

Most candidates fail. "The motion is already right" is a valid result.

## 1. Map

List each moment where something appears, leaves, moves or changes state. For each one, note the file and line, what happens today, and how often one user sees it in a day.

## 2. Gate

A candidate must pass all four questions, in this order. Stop at the first failure.

| Question | It fails when |
| --- | --- |
| How often? | A key starts it, or people see it 100+ times a day. At tens of times a day, only a faint, fast effect passes. |
| Why? | You cannot name one: feedback, where it came from or went, a state change, softening a jump. Delight counts only for rare moments. |
| How fast? | It needs more than 300 ms (dialogs, drawers and toasts: 500 ms). |
| Does it help the work? | It moves data that the user is reading or acting on. |

## 3. Look here

| Look for | Usual answer |
| --- | --- |
| Content that appears, swaps or vanishes at once | Short fade and scale from 0.95–0.97, ease-out |
| A panel or menu with no link to its button | Grow from the button |
| A press with no response | Scale 0.97 on press |
| A row that jumps to a new place | `list-motion` |
| Motion on a key press or an all-day action | Delete it |
| `ease-in`, `transition: all`, `scale(0)`, keyframes on something the user can reverse | Fix it: `review-animations` has the values |
| Almost equal durations and curves across files | One shared token |

## 4. Report

Check each finding at its file and line before you list it. Then give:

1. **Do:** at most 7 rows, best effect for least work first: place, today, purpose, how often, exact change.
2. **Rejected:** up to 5 places that you considered, each with the question that stopped it. This part proves the filter ran.
3. **Best one:** the single change to make first.

Say which findings need someone to feel them in the app. Code cannot show whether a spring feels right.
