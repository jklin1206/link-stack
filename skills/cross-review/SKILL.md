---
name: cross-review
description: "Trigger this if the user says 'cross review', 'review loop' or 'second model', or `link` is about to open a PR."
---

# Cross review

A model from another company reviews the code, in a loop, until both agree. Make the smallest change that satisfies it, and push back on scope creep.

## Reviewer

Read `orchestrator_capabilities`, then start one `delegate_task` with `role: "review"`. Outside T3 Code, use the other company's command line.

| Who wrote the code | Reviewer |
| --- | --- |
| Claude | The latest GPT Sol |
| GPT | The latest Claude Opus |
| The other company cannot run | A fresh agent from the same family, a different model if there is one. Say so in the report |

A model the user names wins. One reviewer at a time.

## Loop

1. **Scope.** Find the base commit, and keep unrelated changes out. Run the project's checks first.
2. **Brief.** Send this:

   ```
   Review only. Do not edit, commit, push, comment on PRs or start subagents.
   Repo: <full path>
   Base: <sha>. Diff with `git diff <base>`, plus untracked files.
   Intent: <1 or 2 sentences>
   Out of scope: <list>
   Checks: <results>

   Read the code around the diff. Find real bugs, broken callers, and anything that does not match the intent.
   Flag code and tests that are not needed. Skip style. Favor the smallest fix.
   Ask for a test only when you name the realistic bug it catches.

   VERDICT: APPROVE or CHANGES
   1 [blocker|should|nit] <file>:<line> <problem>. Fix: <suggestion>
   ```
3. **Judge.** Check each finding in the code yourself. Real: fix it and prove the fix. Wrong: answer with evidence. Nit: decline in one line.
4. **Repeat** while a blocker or should is open, or the code's behavior changed since the last review. Send the brief again, with what you fixed, what you dispute and the new diff. A fix of a few lines that does what the reviewer asked, and that you proved, needs no new round.

At most 3 rounds, or 5 for sign-in, permissions, money, lost data or things that run at once. When fixes make the change much larger, stop and ask.

Done when no blocker or should is open. Out of rounds is not approval: give both sides in two lines each, and let the user decide.

Report the reviewer's model, the rounds, what changed and what you declined.

Adapted from `sol-loop` in [t3dotgg/tstack](https://github.com/t3dotgg/tstack), MIT: [LICENSE](LICENSE).
