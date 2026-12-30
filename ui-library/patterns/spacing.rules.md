# Spaces, sizes and widths

`ui.mjs check` finds spaces, text sizes and corners that are not on these scales. Heights are for you to judge.

| Scale   | Steps in px                          | Use                                                            |
| ------- | ------------------------------------ | -------------------------------------------------------------- |
| Spacing | 1 2 4 6 8 12 16 20 24 32 40 48 64 96 | 1 to 6 only to align an icon or a label                        |
| Text    | 12 13 14 16 20 24 28 32              | 14 is the text of a part. The line is 20                       |
| Corners | 1 2 4 6 8 12 16 24, 999 for round    | A card is 24, a control 12                                     |
| Height  | 28 32 36 40 44 48                    | A control is 36. A row is 48. Under a finger it is at least 44 |

| Between                                                           | Space                  |
| ----------------------------------------------------------------- | ---------------------- |
| An icon and its word, a label and its field, a title and its hint | 4 to 8                 |
| Things of one kind: buttons 8, groups in a toolbar 12, fields 16  | 8 to 16                |
| The edge of a card and its content. A dialog has 24               | 16 to 24               |
| Cards, beside and under each other                                | 16                     |
| Groups without a card, such as filters and a table                | 24                     |
| Sections without a card, each with a title                        | 32 or more             |
| The page and the edge of the window                               | 16 on a phone, else 24 |

- The parent sets the space, with `gap`. Everything of one kind has the same space.
- An inner corner is the outer corner less the space between them.

## Page width

| The page holds                        | How wide                                                                                        |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Only reading, settings or a long form | 900 at most                                                                                     |
| Lists, figures, or several jobs       | All the room up to 1280, in the middle. In a window from 1600, up to 1872, with one more column |
| A board, a map or a wide table        | The full window                                                                                 |

- Two columns are halves, or a wide one and a side one of 360 to 400. Three are for three equal things, or for a window with the room.
- More room means one more column, such as the open record. Never the same content stretched.
- A line of text has 40 to 60 characters, and never more than 75.
