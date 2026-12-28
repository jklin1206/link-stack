---
name: design
description: "Trigger this if the user says 'design', 'prototype', 'UI' or 'options', or a screen is about to change."
---

# Design

The first version must already read as a senior product designer's work, so that the review is short.

## Start here

Find the request in this table. Do only what its row says.

| The request | Do | Versions |
| --- | --- | --- |
| A new screen, flow or product. A new layout or look for several screens | Steps 1 to 5 | 4 |
| A pass over one screen that exists, or it looks flat, crowded, like a document or one long list | Look at the reference screens of its type, then steps 3 and 5. Arrange it again: new spaces and colors on the same stack do not repair it | 4, beside the screen as it was |
| Options for one element, such as a button or a toast | [`prototype.md`](prototype.md), then step 5 | 4, or the number the user named |
| One fault: something jumps, is cut, reads wrong, feels slow | Make the fault happen in the running app. Read the guide that fits, repair it, and do the same action again. Then that guide's checkers | 1 |
| An opinion | Step 5, and change nothing. Report at most ten rows, the worst first: where, what is wrong for the person who uses it, the rule, the exact change. Say what you could not check | 0 |

## What to read

| Read | Where | When |
| --- | --- | --- |
| **Rules** | `~/.link-stack/ui-library/DESIGN.md` | Always, first. It says when to read the files in `rules/` beside it, and which source wins |
| **The app's own rules** | `DESIGN.md` in the root of the app | Always, when it is there |
| **Client look** | The look the client gave | A client sees the work |
| **Parts** | `node ~/.link-stack/ui-library/bin/ui.mjs find "<what the user must do>"` | Step 3 |
| **Real products** | [`references/INDEX.md`](references/INDEX.md), then Mobbin | Step 2. For a pass, only the reference screens |

A guide goes deeper on one subject. Read it when you build or repair that subject, not before.

| Subject | Guide | Checkers in `scripts/` |
| --- | --- | --- |
| Things that move, jump or restart: rows, menus, digits, streamed text, a change of page | [`motion.md`](motion.md) | `check-list-motion` `check-surface-morph` `check-text-motion` `check-page-transitions` |
| Buttons, fields and links in each state. Waiting, saving, a page that feels slow | [`controls.md`](controls.md) | `check-interaction-states` `check-perceived-speed` |
| Tables and charts | [`tables-charts.md`](tables-charts.md) | `check-table-behaviors` `check-chart-motion` |
| Narrow or very wide windows, phones, zoom, a part in a side panel | [`sizes.md`](sizes.md) | `check-responsive-strategy` |
| Labels, errors, empty states, numbers, dates, names, type | [`words-numbers.md`](words-numbers.md) | `check-ux-writing` `scan-casing` `check-data-formatting` `check-date-craft` `check-typography-details` |

## 1. Flow

List who uses it and each task they do, from its trigger to done. Per task, write the steps: screen, what they see, what they do. Then cut: merge steps, choose the likely answer in advance, and put the next action where the eye already is.

Done when every task has its shortest route and no screen is without a task.

## 2. Real examples

Look at the reference screens of each type you will build, then at Mobbin (it needs the user's login: `codex-computer` outside Codex) and at two or three of the best products for this problem. When the right pattern is not clear, or the user asks how others do it, follow [`research.md`](research.md).

Take the reason a detail works, not its look. For each part you take, write one line: the problem it solves for this user. No line, no copy. When you cannot reach a source, say which.

## 3. Arrange, then build

1. Follow "Arrange the page" in `DESIGN.md`. Before any code, write one line for each group on the page, first job first: the job, its shape, its place and width at 1280, and what separates it from the next. Under them, write what goes in a tab or on another page.
2. When the product has no look of its own yet, decide its character: `rules/character.md` in the library.
3. Find a part for each line with `find`, `show` and `add`. **The arrangement chooses the parts, never the other way around.** Take a whole screen from the library only when it holds every line. One that holds some of them gives its pieces, not its layout. An app that has its own components keeps them. When nothing fits, build it from the variables in `base.css`, in a `part-panel`, and say so.
4. Use real names, numbers, dates and lengths from the user's trade. No "Item 1".
5. The screen explains itself with nouns and verbs. No sentence about how to use it. One that says what a step with real consequences will do stays.
6. Build empty, loading, wrong, one item, very many and narrow, not only the good case. When the user picks between versions first, do this after the pick, for the picked one.

Done when the running page at 1280 shows the groups of 1, and nothing else.

## 4. The user picks

Do step 3 once for each of 4 directions, on the 1 or 2 screens that show the work most. Each is a clear choice on one axis: flow, layout, density, emphasis or tone, with a name of 2 or 3 words. Two that differ only in color are one. They are real code in the running app with real data, each at its own address, its code in one place. Show them with `show_versions`.

Done when the user picked. Delete the others and their addresses. What the user approved is now the rule for that app: write its differences and their reason in the app's `DESIGN.md`. When it fits every app, propose the line for the library's `DESIGN.md`.

## 5. Check

1. **Measure the running page** at five widths, in a hidden browser:
   `node <this skill>/scripts/check-layout.mjs <localhost URL> [--state <Playwright storage state of a signed-in app>] [--out <folder>]`
   Repair what it lists in the parent or the token, not on the one element.
2. **Look at all five screenshots.** They show the page to its end. Do the last step of "Arrange the page" on the ones at 1280 and 1600. A fault there goes back to step 3, not to polish.
3. **Run the checkers** of the subjects you built, on the source: `node <this skill>/scripts/<name>.mjs <src>`. For a new screen or part, also `<this skill>/detect/impeccable detect <src or URL>`.
4. **Go through "Before you finish"**, the last part of `DESIGN.md`.

Checkers find candidates, not verdicts: `✗` is likely real, `?` needs a look. What the user approved wins over a checker, and so do `DESIGN.md` and the client look. `check-layout` presses nothing and turns motion off, so it cannot see a fault in a menu or in motion. A name with brackets in a message, such as `flip()` or `f.money()`, is not here: use `motion.ts` and `format.ts` of the library. Without Google Chrome, `impeccable` needs `CHROME_PATH` and `IMPECCABLE_BROWSER` set to the `chrome-headless-shell` in `~/Library/Caches/ms-playwright`.

Done when each finding is fixed or named as a false alarm, and you saw the change run.

Credits and licenses: [`CREDITS.md`](CREDITS.md).
