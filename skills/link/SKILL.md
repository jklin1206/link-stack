---
name: link
description: "Trigger this if the user says 'link this', 'ship it', 'test it', 'break it' or 'optimize', or an app is about to change."
---

# Link

Take the work from request to a PR that is ready to merge. The user decides twice at most, once the goal is clear: which design, and then merge or hold. Everything between is yours, so keep the process out of your messages.

A tiny change with one sensible result, such as new wording or a spacing fix, skips all of this: build it, check it in the app, show it.

"Ship it" on finished work starts at step 3. "Test it" or "break it" is only [TEST.md](TEST.md). "Optimize" follows [OPTIMIZE.md](OPTIMIZE.md) through every step.

You may commit, push, rebase and `--force-with-lease` this work's own branch, and open its PR. **Never merge, or turn on auto-merge, before the user approves the card or says "merge".**

## 1. Decide

Could two good designers build this differently, in a way the user would notice?

- **No**, such as a bug with one right result: go to step 2.
- **Yes:** run `design`, show the versions and stop. No PR before the pick. Build only the main path, with sample data, in a folder of its own, so that no production file changes.

Settle everything else yourself: run something to find out, or take the choice that is easy to change, and tell the user at the end. Stop and ask only when a choice would change what the user picked, lose data, cost money or reach other people.

For a new app or a large feature, write a spec of one page or less first. Run `grill-with-ui` only when the thread does not make clear what the user wants. After the pick, hand the build to a fresh thread: [HANDOFF.md](HANDOFF.md).

## 2. Build

Work on a branch. Build one part at a time, and prove each one in the real app: [BUILD.md](BUILD.md). For a bug, see the bug first. Remove what the work replaces. Ask before you add a second app, repo or service, or delete an old one.

## 3. Check

1. **Polish.** When the screen changed, run `polish`.
2. **Clean.** Run `deslop`. Then read your diff against the request.
3. **Run** lint, type check and the tests that cover the changed files.
4. **Test.** A fresh agent uses the app and tries to break it: [TEST.md](TEST.md).
5. **Review.** Run `cross-review`.

After any later edit, repeat only the checks it could affect.

## 4. PR

Rebase on the latest default branch and open a real PR, not a draft. Keep it short:

- **Title:** why the change matters, in plain words and the repo's title style. Not a list of what you edited.
- **Problem and fix:** two or three sentences, from the user's own request. "My 'new worktree' default was ignored when I started a thread. Now your preferences always apply."
- **Pictures:** before and after, when the screen changed.
- **Verification:** how you proved it, such as the steps and what you saw. List each rule from the plan with its proof. Say what you did not test.

No list of files, and no line that names the model or the tool that wrote it. Check it for secrets and private details.

Call `watch_pull_request`. Fix what fails, and answer each comment with a fix or a reason. When no CI runs the full test suite, run it yourself.

## 5. Merge or hold

When the PR is up to date, its checks are green and no comment is open, write the PR link, any risk, the choices you made alone, and your recommendation: merge or hold. Then call `submit_for_review`. Skip the card only when there is nothing to see or try, and ask in text instead.

- **Approved, or "merge":** if the PR changed since the card, show a new card. If the merge deploys, releases or installs, ask first. Else merge it the repo's normal way and see that it merged.
- **Change requested, "hold", or any doubt:** make the PR a draft first. Fix it, repeat the checks it affects, mark it ready, and show a new card.

Without a remote, the card comes without a PR. On approval, merge the branch into the local one it started from.
