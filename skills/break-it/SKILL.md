---
name: break-it
description: End-to-end (e2e) testing by a fresh agent that uses the running app and tries to break a change before the user sees it. Use when a visible app change that left choices open, or that can break other parts, is built and proven, or when the user says "test it", "break it", "does it work?", "e2e test this" or "verify Link".
---

# Break it

This is end-to-end testing by an agent, on what changed only. It does not write a suite of saved browser scripts.

You know how the work is meant to be used, so you miss what a stranger finds. A **tester** is a new agent that has not seen your work and uses the real app. The user has asked for these testers.

## 1. Choose the testers

| The change | Send |
| --- | --- |
| **Small**: has one sensible result, and nothing outside it can break | Nobody. Use it yourself once, the normal way and with one likely mistake. Say what you saw, and stop here. |
| **Normal**: any other | One **Tester** |
| **Risky**: stored data, sign-in or permissions, money, another system, or code that several features share | A **Happy path** tester and a **Breaker**, at the same time |
| Replaces a whole screen or feature | Also a **Regression** tester |

List the **areas** first: each task a user can do that the change touches. The bold word is the card's `size`. Done when each part of the diff that a user can notice belongs to an area.

## 2. Start the app

In a `link` checkout (T3 Code), follow [T3-CODE.md](T3-CODE.md) for this step: it starts the copies and gives each tester its command.

Elsewhere, run the app once per tester, each on its own free port with its own data. If they would share a database, give each a copy, or send them one after another. A Regression tester also needs the version from before the change on a port.

Open the changed screen in each copy and see the change there, with the data it needs. Run builds and test suites before the testers start or after they report: a loaded machine slows them and makes tests fail.

## 3. Send them

Use `delegate_task`: the review card is refused without a tester's report, and it accepts one only from an agent with its own connection, which a built-in subagent does not have. Outside T3 Code, where `delegate_task` does not exist, list their results as your own checks. A model like `sonnet` is enough.

Give each one the project folder, its address or command, the areas, what the app should do, its brief, and the ending. Keep your own suspicions out, so that it looks everywhere.

| Role | Brief |
| --- | --- |
| Tester | "You have 8 minutes. First do each task once, from start to end, as it is meant to be done. Leave the screen, come back, and check that the result is still what a user expects. Then try to break the same tasks: take the groups in EDGE-CASES that this change can break, the likeliest first." |
| Happy path | "You have 10 minutes. Do each task once, from start to end, as it is meant to be done. After each one, leave the screen, come back, and check that the result is still what a user expects. Then use the features next to it." |
| Breaker | "You have 5 minutes. Stay on what changed. Try the groups in EDGE-CASES that this change can break, the likeliest first. Give one check per group." |
| Regression | "List every feature of the old version. Use each one in both versions with the same input. Every difference that the request does not explain is a finding." |

Replace EDGE-CASES with the full path of [EDGE-CASES.md](EDGE-CASES.md). For a new app or screen, put this first in the brief of the Tester or Happy path tester, and give it the goal in place of the tasks: "You have never seen this app. Look at it for a moment, and say what you think it is for and what you would press. Then reach the goal. Report where you did not know what to do."

Ending: "Use only the app: read no source code, edit no files, and open no windows on the user's screen. Report only what you saw. Call `report_second_check` once, last, with your role and the method `used_app`. If the app will not run, report that with it. Reply with its checkId, each problem with its steps and how often you saw it, and what you did not cover."

## 4. Fix

Wait for every report before you edit or show the work, because the testers use your files and the card needs their reports.

Repeat each finding yourself. To learn if it is new, repeat it in the version from before the change.

| The finding | Do this |
| --- | --- |
| Is new, or is in the work | Fix it. |
| Is also in the old version, outside the request | Report it. The user decides. |
| Matches the docs, or is a matter of taste | Report it as it is, with the reason. |
| Does not repeat | Report it as not repeated. |

Fix everything in one round. Then repeat the tester's steps in the running app: that is the proof, and the finding is `fixed` on the card. Send one more tester only when a fix rewrote a large part of the feature, and give it only that part.

**Keep a test** only when types, lint and the existing tests would miss it, and one of these is true: a normal user would meet the bug, or it can harm data, security, money or running work. Add it to the closest existing test file, and see it fail without the change. Let it run the real code: mock only what you cannot run, such as a paid or outside service. Delete every other test that this work added, except those the user asked for. "Tests kept: none" is a normal result. A stricter rule in the repo wins.

Done when every tester has reported, each finding has one row of the table, and you saw each fix work.
