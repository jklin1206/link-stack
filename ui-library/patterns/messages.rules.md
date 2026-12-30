# Messages

| You say                                                   | Use                                                  |
| --------------------------------------------------------- | ---------------------------------------------------- |
| It worked, and the person sees it on the screen           | Nothing more. The row changes, the button says Saved |
| It worked, and the result left the view, or can be undone | `toast`                                              |
| Something is wrong in this field or form                  | The message of the field, `form-problems`            |
| Something is wrong or matters in this part                | `notice` beside it. It stays until it is solved      |
| It is about the whole app                                 | `banner`                                             |
| The person must decide before anything goes on            | `confirm-dialog`                                     |
| The list is empty                                         | `empty-state`, with the first step                   |
| A page cannot show                                        | `problem-screen`                                     |

- **Name the thing**: "Loaf order 18 packed", never "Packed".
- **A failure that the person must act on is never only a `toast`.** It goes away before they are ready.
- Give messages about one thing the same `about`, and `Toaster` a `place`. Then old news goes by itself.
- Mark what a message may not cover with `data-part-clear`.
