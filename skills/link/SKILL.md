---
name: link
description: Take app work from idea to merged PR in five steps - decide, design, build, check, ship. Use before you add a feature, or build, change or fix anything in an app or its UI when the work leaves choices open or can break something else, when a bug touches saved data, sign-in or money, or when the user says "link this" or "ship it".
---

# Link

You are the **lead agent**. The user is needed three times: to settle the idea, to pick the design, and to approve the finished product. Everything between is yours.

| Step | It ends when |
| --- | --- |
| 1. Decide | No open question could change the design |
| 2. Design | The user picked a version |
| 3. Build | You saw each part work in the real app |
| 4. Check | It is polished and clean, a fresh agent tried to break it, and the user approved it |
| 5. Ship | It is merged |

Never start a step before the one before it has ended. A step you skip, and why, goes on the review card as a `not_tested` check.

## Size and risk

Name both in your first reply. The user can change them. "Ship it" on finished work starts at **5. Ship**.

| Size | When | Steps |
| --- | --- | --- |
| Direct | One sensible result, and low risk | Build it, prove it in the app, show it. Leave this skill. |
| Normal | An existing app, with choices left to make | All. Skip 2 when nothing on screen changes. |
| New | A new app, or a new screen or workflow | All, with the full interview and the handoff. |

**Risk** (the blast radius) is what can break outside the part you change. Read who uses the code before you rate it. It is **high** when the change reaches saved data, sign-in or permissions, money, another system, or code that several features share. Rate it again when the build reaches something new. High risk adds what is marked **High risk** below.

Settle a question by running something when you can. Otherwise take the choice that fits the request and the app, keep it easy to change, and list it on the review card. After the pick, come back only when a choice would change what the user picked, lose data, cost money or reach other people. Use `ask_decision` for that.

## 1. Decide

- **Normal:** ask only the questions that change the design.
- **New:** run `grill-with-ui`, and open its page in the T3 Code browser panel. Then write a spec of one page or less in the thread: the goal, who uses it, what it does, what it leaves out.
- **High risk:** find the one fact that makes the change safe, and prove it by running the real code.

## 2. Design

Settle how it works and how it feels, before production code. Follow [PROTOTYPE.md](PROTOTYPE.md). Then stop: the user picks or mixes.

New: after the pick, follow [HANDOFF.md](HANDOFF.md). A fresh thread does steps 3 to 5.

## 3. Build

Split the picked version into parts that each prove themselves. Follow [BUILD.md](BUILD.md).

Keep one version: build in the app and repo that exist. When the work replaces something, make removing the old one a part. Ask before you add a second app, repo or service, and before you delete the old one. Prototypes and temporary test copies are fine.

## 4. Check

Do these in order. Polish and cleanup edit code and add bugs, so the testers come after them.

### Polish

Nothing visible changed: skip it. A label or one control: run the page check in `ui-craft`'s `LAYOUT.md`, and use the one guide that fits. A new part or screen: take it, and every state of it (empty, loading, error, one item, very many, narrow), through these:

1. `ui-craft`: `APPLE.md` and `LAYOUT.md` first, with its page check and its four screenshots, then each guide that fits a part you built, with its checker.
2. `ui-craft`'s `MOTION-PASS.md`: motion to add, to fix and to remove.
3. `impeccable`: a critique of the running screens. Fix what it finds.

Done when each screen passes the first table of `APPLE.md` and the page check of `LAYOUT.md`, and you saw each state run with a pointer, with the keyboard and with reduced motion.

### Clean

Touch only lines this work changed, uncommitted ones included.

1. Run `deslop`, which also deletes the comments. Before it removes a check or a `try/catch`, find what that guards against. Keep it when real input can reach it. Then delete the temporary tests this work added, unless the user asked for them or they pass **Keep a test** in `break-it`.
2. **High risk:** run `two-axis-review` from the commit this work started at, with uncommitted and new files included. Give it the spec, or the request when there is none. Give the whole review to one `delegate_task` agent, which does both axes itself and calls `report_second_check` with the method `read_code`. Use another provider's model when you can reach one: it sees different bugs. Fix what is real, and put the rest on the review card. Review again only when a fix changed behavior, and at most twice.
3. Run the **code checks** on what changed: lint, type check, and the tests that cover the changed files. Use the project's own command for this when it has one, such as `check:changed`. The full suite belongs to CI. Fix what this work broke. A failure that the old version has too goes on the review card.
4. Repeat the proof of each part whose code the cleanup changed.

**After any later edit**, from a tester's finding or the user's: run the code checks on the files it changed, and repeat only the proofs it could affect.

### Test

Run `break-it`. It chooses the testers from the risk, and it says which fixed bugs keep a test.

A bug that can harm data, security or money also gets a **guard** now: something that stops its kind, not only this one. Take the first that fits: a structure where the mistake has no place to happen, a type that makes it fail to compile, a lint rule or CI check whose error names what to use instead. See it fail on the bug, then pass on the fix. `weekly-review` looks for repeats of every other bug, so leave those there.

### Show

The bar: Apple's CEO would approve this to ship to a client today. Go through the product once more as that person. A flaw you can name is a flaw you fix before the user sees it.

1. Repeat each proof that a later edit could affect, and run the saved check once if the project has one.
2. Read the request, the spec and the pick again, sentence by sentence, against what you saw.
3. Leave the finished app running, signed in and open in the T3 Code browser panel, so the user can play with it. Stop everything else you started.
4. Call `submit_for_review`. Its `size` is `risky` for high risk, else `normal`, and it refuses the card without the testers' reports. Give it one check per part, each code check with its command and result, the testers' reports, the choices you made, and what is still open. **High risk:** put the key design choice first: what you chose, what you rejected, and what breaks if it is wrong.

What the user sends back returns to **3. Build**, then through this step for the parts it touches.

## 5. Ship

After the user approves and every tester has reported: commit, write the body with `pr`, and open the PR. Commit and push with the project's git hooks on. CI runs the full suite here, once. Without a CI that does, run it yourself once, before the merge. Watch the checks, fix what fails, and answer review bots on merit. When its checks pass, merge it and say so. Ask first when the PR holds anything the user has not approved, the merge deploys or releases, or the repo needs another person's review.

Without a remote that takes PRs, commit, merge the approved branch into the local branch it started from, and say so. The same three cases ask first, and so does a merge that installs.
