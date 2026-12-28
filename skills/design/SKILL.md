---
name: design
description: "Everything that people see or do in an interface: design, build, change, fix or judge a screen, page, component or flow. Use before you answer or touch code when a UI is new or changes, when it looks dense, ugly, misaligned, too big or too small, feels clunky, slow or jumpy, or is hard to use on a phone, when the user asks where something should go, how it should show, for options or for how other apps do it, and for tables, charts, forms, dates, labels, loading and animation."
---

# Design

The first version must already read as a senior product designer's work, so that the review is short. Take what exists: a real product shows how the flow works, `DESIGN.md` gives the rules, the library gives the parts.

| Source | Where | It decides |
| --- | --- | --- |
| Rules | `~/.link-stack/ui-library/DESIGN.md` | Sizes, layout, look, behavior, access. Read it in full before you touch a screen |
| The app's own rules | `DESIGN.md` in the root of the app | Its differences. It wins |
| Client look | The look the client gave, for work that a client sees | Color, type, density, what comes first. It wins too |
| Parts | `node ~/.link-stack/ui-library/bin/ui.mjs find "<what the user must do>"` | The components, their props and when to use each |
| Real products | [`references/INDEX.md`](references/INDEX.md), then Mobbin | How the flow and the screen are arranged |

## A problem in a screen that exists

Read `DESIGN.md`, then the guide that fits the problem, before you name a cause or a fix. Change it, then do step 5.

| Problem | Guide | Checkers in `scripts/` |
| --- | --- | --- |
| Something moves, jumps, restarts, or should move. Rows, menus, digits, streamed text, a change of page | [`motion.md`](motion.md) | `check-list-motion` `check-surface-morph` `check-text-motion` `check-page-transitions` |
| A button, field or link in each of its states. Waiting, spinners, skeletons, saving, a page that feels slow | [`controls.md`](controls.md) | `check-interaction-states` `check-perceived-speed` |
| Tables: sort, select, edit, sticky, many rows. Charts | [`tables-charts.md`](tables-charts.md) | `check-table-behaviors` `check-chart-motion` |
| A narrow or very wide window, a phone, a side panel, cards that are too large or need scrolling, zoom, the notch, the keyboard over the page | [`sizes.md`](sizes.md) | `check-responsive-strategy`, and `check-layout` on the running page |
| Labels, errors, empty states, capitals. Money, numbers, dates, time zones, plurals, long names. Type, quotes, wrapping | [`words-numbers.md`](words-numbers.md) | `check-ux-writing` `scan-casing` `check-data-formatting` `check-date-craft` `check-typography-details` |

## A new screen, flow or look

All five steps. The guides above serve the parts of it.

### 1. Flow

List who uses it and each task they do, from its trigger to done. Per task, write the steps: screen, what they see, what they do. Then cut: merge screens, remove steps, choose the likely answer in advance, and put the next action where the eye already is.

Done when every task has its shortest route and no screen is without a task.

### 2. Real examples

Look at the reference screens for each type of screen you will build, then at Mobbin (it needs the user's login: `codex-computer` outside Codex) and at two or three of the best products for this problem. When the right pattern is not clear, or the user asks how others do it, follow [`research.md`](research.md).

Take the reason a detail works, not its look. For each part you take, write one line: the problem it solves for this user. No line, no copy. When you cannot reach a source, say which.

### 3. Build

1. Per screen, write its one job, the next action and the few facts that action needs. That list is the screen. Each fact, control and feature is there once. What a decision needs stays: the status, whose turn it is.
2. `find` the largest part that fits, a whole screen first. `show` it, then `add` it. An app that has its own components keeps them. When nothing fits, build from the nearest part and say so.
3. Use real names, numbers, dates and lengths from the user's trade. No "Item 1".
4. The screen explains itself. Labels are nouns and verbs. No sentence about the interface, and none that repeats a number in view. A control that needs a sentence gets a new design.
5. Build empty, loading, wrong, one item, very many and narrow, not only the good case.

Done when every element traces to the list in 1.

### 4. The user picks

| Request | Show |
| --- | --- |
| A new screen or flow, or a change to the look or layout of more than one screen ("basic", "not elegant") | 2 to 4 directions of the 1 or 2 screens that show it most |
| "3 options for this" | That number, or 3, of the one element |

Each is a clear choice on one axis: flow, layout, density, emphasis or tone, with a name of 2 or 3 words. Two that differ only in color are one. Build them as real code in the running app with real data, each at its own address, its code in one place. Show them with `show_versions`. For more than 4 of one element, use the picker in `~/.link-stack/skills/prototype/SKILL.md`.

Done when the user picked. Delete the others and their addresses. What the user approved is now the rule for that app: write its differences and their reason in the app's `DESIGN.md`. When it fits every app, propose the line for the library's `DESIGN.md`.

### 5. Check

Polish comes after the pick. The approved design wins over a checker.

1. Read each guide above that fits a part you built. Fix what differs.

2. Check the running page at 390, 768, 1280, 1600 and 1920, in a hidden browser:
   `node <this skill>/scripts/check-layout.mjs <localhost URL> [--state <Playwright storage state of a signed-in app>] [--out <folder>]`
   Fix what it lists in the parent or the token, not on the one element. Then look at all five screenshots, because it cannot judge what the eye sees first, whether space is dead, whether the groups can be told apart at a glance, or what looks crowded or lost.
3. For a new part or screen, run the checkers of the guides that fit on the source, `node <this skill>/scripts/<name>.mjs <src>`, and the pattern detector: `<this skill>/detect/impeccable detect <src or URL>`. Without Google Chrome, a check of a URL needs `CHROME_PATH` and `IMPECCABLE_BROWSER` set to the `chrome-headless-shell` in `~/Library/Caches/ms-playwright`.
4. Finish with the last part of `DESIGN.md`.

Checkers find candidates, not verdicts. `✗` is likely real, `?` needs a look, and `DESIGN.md` wins where a message gives another value. A name with brackets in a message, such as `flip()` or `f.money()`, is a helper of the checker's author that is not here: use `motion.ts` and `format.ts` of the library.

Done when each finding is fixed or named as a false alarm, and you saw the change run.

## Review only

Asked for an opinion on a screen, run it, do step 5 and change nothing. Report the worst first, at most ten rows: where, what is wrong for the person who uses it, the rule, the exact change. Say what you could not check.

Credits and licenses: [`CREDITS.md`](CREDITS.md).
