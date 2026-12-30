# Rules for this library

A rule lives in the strictest place that can hold it, and in one place only:

1. **The part decides.** Then an app needs no rule.
2. **A check finds it**: `lint/` in an app, `test/` in this library.
3. **It is written down**, only when it needs judgment.

| Place                                    | Holds                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `DESIGN.md`                              | What holds on every screen, and the index of the patterns                                        |
| `patterns/<topic>.rules.md`              | What holds across parts: forms, lists, messages                                                  |
| `src/components/<id>/<id>.rules.md`      | One part: what it is, when to use it, when not, its rules, and `find`: what people would call it |
| `src/components/<id>/<id>.example.tsx`   | A working example. The site renders it, and `show` prints it                                     |
| `src/components/<id>/<Name>.tsx`, `.css` | The part. Its exported types are its documented props                                            |
| `src/components/order.json`              | Its level (Screens, Flows, Blocks, Controls) and group. `find` puts screens first                |
| `src/components/making-a-part.rules.md`  | What every part does by itself                                                                   |
| `src/base/`                              | What several parts share. `base.css` holds the variables                                         |

`add` copies a part and all it imports into one folder of an app, so a file name is there once in the whole library.

**To add a part:** read `making-a-part.rules.md`. Build it from the parts that exist. Write its folder, put the id in `order.json`, add a test that uses it by mouse and keyboard to `test/controls.spec.ts` or `test/work.spec.ts`, and a need in other words to `test/command.test.mjs`.

**To add a rule:** first try to build it into the part, then to check it. Write it down last, as short as it goes, with the reason or what to do instead. Remove what it replaces.

- The library is a product of its own. Never name, show or link another product as a source. Example data is invented.
- Data and callbacks come from the app. A part holds only what the person has not sent yet.
- Import only React, `@base-ui/react` and files in `src`, and use nothing newer than ES2022. An app may not have it.
- Names of classes, variables and keyframes start with `part-`. An app may hold another library too.
- Take numbers, dates and lists from `format`. Do not write them again in a part.
- `src/base/credits.md` holds the notice for adapted code, and every copy brings it along. Add to it there only.
- Run `npm run check` before you finish.
