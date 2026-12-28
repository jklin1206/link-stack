# Rules for this library

A part is four things. The site, the agent text and the command all read them, so write each fact once.

| File                         | Holds                                                                                                                  |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `src/parts/<id>.json`        | What it is, when to use it, when not, its rules, and `needs`: phrases a person would use for it, which `find` searches |
| `src/parts/<id>.example.tsx` | A working example. The site renders it, and `show` prints it                                                           |
| `src/ui/<Name>.tsx`          | The part. Its exported types are its documented props                                                                  |
| `src/ui/<Name>.css`          | Its styles                                                                                                             |
| `src/parts/order.json`       | Its level (Screens, Flows, Blocks, Controls) and group. `find` puts screens first                                      |

To add one: write the four files, put the id in `src/parts/order.json`, add a test that uses it by mouse and keyboard to `test/controls.spec.ts` or `test/work.spec.ts`, and add a need in other words to `test/command.test.mjs`.

Read `DESIGN.md` before you change how a part looks, and `rules/behavior.md` and `rules/access.md` before you write one. Build a new part from the parts that exist.

- The library is a product of its own. Never name, show or link another product as a source.
- Data and callbacks come from the app. A part holds only what the person has not sent yet.
- Colors, font and corners come only from the variables in `base.css`, so a client's look needs no edits to a part.
- Pass a callback that saves or sends through `useTasks`. It shows the wait, blocks a second click and offers a retry.
- Import only React, `@base-ui/react` and files in `src/ui`, and use nothing newer than ES2022. An app may not have it.
- Names of classes, variables and keyframes start with `part-`. An app may hold another library too.
- Take motion from `motion.ts`, and numbers, dates and lists from `format.ts`. Do not write them again in a part.
- `src/ui/credits.md` holds the notice for adapted code, and every copy brings it along. Keep it, and add to it there only.
- Motion stays under 300 ms, except a spinner. Keyboard actions and reduced motion are instant.
- Example data is invented.
- Run `npm run check` before you finish. For the look, follow the last part of `DESIGN.md`.
