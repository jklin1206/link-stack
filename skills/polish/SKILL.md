---
name: polish
description: "Trigger this if the user says 'polish', 'animate' or 'make it feel better', or a picked screen needs finishing, or one thing on a screen jumps, is cut off, reads wrong or feels slow."
---

# Polish

The screen is picked. Make it feel great to use. Do not change the layout or flow: when one is wrong, say so and go back to `design`. The rules are in `~/.link-stack/ui-library/DESIGN.md`, and the app's own if it has one.

**One fault or small change:** make it happen in the running app, fix it, do the same action again, then step 5. Skip the rest.

1. **Use it.** Do the whole task by pointer, by keyboard and at phone width. Record it. Write down every moment that feels slow, jumps, looks cheap or leaves you unsure.
2. **Parts.** Replace weak or homemade controls with the ones in our library: `node ~/.link-stack/ui-library/bin/ui.mjs find "<need>"`.
3. **States.** Every control answers hover, press, focus, off and busy. Every view has empty, loading, error, one item and very many.
4. **Motion.** Move only what shows where something came from or went. One thing at a time, for the times in `motion.rules.md`, and the next click can interrupt it. With reduced motion only layers and changed icons fade, and nothing travels. Replay what you built at a tenth of its speed and fix what shows.
5. **Check.** Run `node <this skill>/scripts/check.mjs <src>`, then `check-layout.mjs <url>`. Fix what they find, or say why it is a false alarm.
6. **Show** the same steps again, before and after.

Go deeper only where you found a problem: the file in `~/.link-stack/ui-library/patterns/` that `DESIGN.md` names for it, [motion](motion.md), [controls](controls.md), [tables and charts](tables-charts.md), [sizes](sizes.md), [words and numbers](words-numbers.md).

Done when you can use it from start to end and name nothing you would fix.
