---
name: design
description: "Trigger this if the user says 'design', 'mockup', 'prototype' or 'options', or a screen is about to change."
---

# Design

Find the right screens and flow. `polish` makes them feel good after the pick.

- **One fault, or a small change to a screen that exists:** go to `polish`.
- **Options for one element,** such as a button: follow [prototype.md](prototype.md).
- **An opinion:** walk it as in step 5 and change nothing. List at most ten faults, worst first, each with its fix.
- **Anything else:** the steps below.

1. **Jobs.** List what people come to do, most important first. Write the steps for each, then cut steps.
2. **Look.** Find 5 to 8 products that solve this, from top companies such as Apple, Linear, Vercel, Google and Meta. Open Mobbin in the T3 Code browser first. If it is signed out, open its login page, ask me to sign in, and wait. Use [the listed screens](references/INDEX.md) only when I say so. Save the screenshots, and say what you take from each and why. When the right pattern is unclear, follow [research.md](research.md).
3. **Arrange.** Read `~/.link-stack/ui-library/DESIGN.md`, and the app's own if it has one. For client work, also follow the look the client gave. Before code, write one line per area of the screen: its job, its size, its place. Then choose parts from our library: `node ~/.link-stack/ui-library/bin/ui.mjs find "<what the user must do>"`. The arrangement chooses the parts, never the other way around.
4. **Mock up 4 versions** that work differently, not only in color. Use real data. The main path clicks from start to end.
5. **Walk it.** Do the whole task in each version and screenshot every step. For a screen that exists, do the same on the old one first. Run `node ~/.link-stack/skills/polish/scripts/check-layout.mjs <url>`. Fix what looks wrong.
6. **Show** the steps in order with `show_versions`, old beside new. Say when each wins and which you recommend. The user picks.

Leave for `polish`: animation, loading and error states, fine spacing.

Done when the user picked. Delete the others, and write what the pick changed from our rules in the app's own `DESIGN.md`.
