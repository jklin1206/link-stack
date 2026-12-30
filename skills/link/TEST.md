# Test

You know how the work is meant to be used, so you miss what a stranger finds. A **tester** is a new agent that has not seen your work and uses the real app. The user has asked for these testers.

## 1. Choose

| The change | Send | Card `size` |
| --- | --- | --- |
| Tiny, with one sensible result | Nobody. Use it once yourself, with one likely mistake too. | `small` |
| Any other | A Tester | `normal` |
| Touches saved data, sign-in or permissions, money, another system, or code that several features share | A Tester and a Breaker, at the same time | `risky` |

## 2. Start the app

In a `link` checkout (T3 Code), follow [T3-CODE.md](T3-CODE.md) for this step.

Elsewhere, run the app once per tester, each on its own free port with its own copy of the data. Open the changed screen in each and see the change there. Run no builds or test suites while they work.

## 3. Send them

Use `delegate_task`, because the review card accepts no report from a built-in subagent. Without that tool, list their results as your own checks. A model like `sonnet` is enough.

Give each one the project folder, its address or command, the tasks a user can do that the change touches, what the app should do, the rules from the plan as things to break, its brief and the ending. Keep your suspicions out.

| Role | Brief |
| --- | --- |
| Tester | "You have 8 minutes. Do each task once as it is meant to be done. Leave the screen, come back, and check the result. Then try to break the same tasks with the groups in EDGE-CASES that fit, the likeliest first." |
| Breaker | "You have 5 minutes. Only try to break what changed, with the groups in EDGE-CASES that fit, the likeliest first." |

Replace EDGE-CASES with the full path of [EDGE-CASES.md](EDGE-CASES.md). Two additions for the Tester:

- New app or screen: "You have never seen this. Say what you think it is for, then reach the goal. Report where you did not know what to do."
- Replaces a screen or feature: give it the old version too, on its own port. "Use every old feature in both. Report each difference the request does not explain."

Ending: "Use only the app: read no source code, edit no files, and open no windows on the user's screen. Report only what you saw. Call `report_second_check` once, last, with your role and the method `used_app`, also if the app will not run. Reply with its checkId, each problem with its steps, and what you did not cover."

## 4. Fix

Wait for every report before you edit, because the testers use your files. Repeat each finding yourself.

- New, or part of the work: fix it, then repeat the tester's steps in the app.
- Also in the old version and outside the request, or a matter of taste: report it.
- Does not repeat: say so.

Send another tester only when a fix rewrote a large part.

Keep a new test only for a bug that would hurt a real user and that nothing else would catch. See it fail without the fix. Keep the property tests that prove a rule. Delete the other tests this work added, unless the user or the repo asks for them.
