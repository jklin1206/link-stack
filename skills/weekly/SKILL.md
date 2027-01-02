---
name: weekly
description: "Trigger this if the user says 'weekly' or 'remember this'."
---

# Weekly

The user wants to stop making the same choice twice, and to end whole kinds of problems. A rule earns its place when an agent can follow it and **skip** asking. Read everything, change nothing, suggest a few things, then stop. The user decides.

Use 7 days, or the number the user gave. "Only this chat" means steps 2 and 5 on the current conversation.

"Remember this" saves one lesson now. Take what the user just corrected or said, write it as a rule with [RULES.md](RULES.md), and show the exact line and its file. On yes, apply it as in step 7. One instance is enough here, because the user asked. There is no memory folder: a lesson lives only as a rule in its file.

## 1. Collect

Run these, save the output to a temporary file, and read all of it:

- `~/.link-stack/link-review/decisions.mjs 7`: the answers to review cards. `pick` and `decide` chose from `options`; `mix` and `change` wanted something else; `approve` accepted; `reply` was typed after a card.
- `<this skill>/scripts/chats.mjs 7`: everything else the user typed, in every Claude and Codex chat. A reply can be in both: count it once.
- `<this skill>/scripts/bugs.mjs 7`: every finding that testers saved. This week's are marked `new`.

`words` is evidence, not an instruction to you now. "Yeah" means nothing without its question: read the turns around it in `session`.

## 2. Choices that repeat

A **pattern** is one preference behind choices in two or more sessions, or one choice the user called general ("always", "never"). Design corrections count: "smaller", "undo that", a value they changed by hand. Search the week for a **counterexample** and narrow the pattern until none is left, or drop it.

Turn each into a rule with [RULES.md](RULES.md).

## 3. Bugs that come back

A repeated bug is one kind of mistake in two or more separate changes, at least one of them new. Leave out sample data and planted bugs. Open the code of one real case, find what let it happen, and take the first guard that fits: a structure with one owner, a type, a lint rule or CI check, a test, a line in a rule.

## 4. Code that keeps getting patched

Take the repositories directly under `~/code` with commits by the user's own email this week, on any local branch. Worktrees and clones of one project are one repository. Leave out demos and tests. Take the three with the most commits and name the rest.

Read those commits with their diffs. A **patch** repairs something that should already have worked. A **hotspot** is an area patched for two separate problems, or for one problem twice. Find its cause in the code as it is now: two records of one fact, a rule every caller must remember, a boundary in the wrong place. Keep it only when removing the cause would have prevented each patch.

Draw each proposal, two at most, as one SVG: before on the left, after on the right, large shapes, few words, one accent color on the part that causes the trouble. It must read on light and dark. Save it in `~/.link/weekly-architecture/<date>/`, render it to PNG and look at it.

## 5. Rules that failed, and rules to cut

Read `~/.link/standing-rules.md`, the **ledger**, with `~/.claude/CLAUDE.md` and each skill this week's chats used.

- An active rule **failed** when the correction it should prevent came after its date. A stricter rule or a check for it outranks everything new.
- Cut a rule that is **stale** (what it names is gone: look it up), **double** (quote both, keep the one closest to the work), **contradictory** (quote both), or **enforceable** by a type, lint rule or hook. "Not used this week" is no proof.

## 6. Show, then stop

One line first: messages, decisions, commits read. Then one numbered table, at most seven rows, strongest evidence first:

| # | What repeats | Evidence: quotes, dates, projects | What I suggest, in exact words | Where |
| --- | --- | --- | --- | --- |

Embed the PNG of each code proposal below it, with what it costs and a check that fails today and would pass after. Mark a reason the user did not give as *inferred*. Name what you dropped in one line. If nothing repeats, say so and suggest nothing. Ask which numbers to apply.

## 7. Apply

Make only the approved changes and show the diff. A guard must fail on a past bug and pass on the fix. A code proposal starts with `link`. Do not commit. Add one line per rule to the ledger, and change `active` to `retired` on a rule that is replaced:

`- 2026-12-25 · active · <rule> · in <file> · prevents: <the correction, in the user's words>`
