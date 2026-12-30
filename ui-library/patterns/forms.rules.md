# Forms

| The answer is                    | Use                                                 |
| -------------------------------- | --------------------------------------------------- |
| One of up to 5, all worth seeing | `radio-group`, or `choice-cards` with help for each |
| One of a list that people know   | `select`                                            |
| One of a long list               | `combobox`                                          |
| Yes or no, saved with the form   | `checkbox`                                          |
| On or off, at once               | `switch`                                            |
| One fact on a page of facts      | `fact-list` or `inline-edit`                        |

- **The button that sends stays on.** A press shows every problem at once in `form-problems`, and moves the focus there. A pale button would not say what is missing.
- A problem goes away the moment it is solved, also from the list at the top.
- When something cannot be checked because a part is missing, say that.
- Mark the few fields that are optional.
- **Read-only** is a value to read and copy. **Pale** is an action that does not fit now. **Gone** is what this person may never do.
- What the agent filled in is an `agent-field`: a mark, a reason and a way back.
- A value that came from somewhere else, such as a filter, says so beside the field.
- A field that holds a suggestion chooses its text on focus, so the first key replaces it.
- Changes on a long page use `save-bar`.
