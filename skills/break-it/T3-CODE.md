# Testing T3 Code (Link)

How to do step 2 of [`break-it`](SKILL.md), "Start the app", in a `link` checkout, and what to add to each tester's brief.

This replaces the look through the Browser panel in `test-t3-app` for this pass only: testers cannot share one tab or one set of data. Mobile and Electron-only changes are out of reach here; use `test-t3-mobile` for mobile.

Find the page in the checkout's `docs/user/` that describes each area. That page is the expected behaviour; `thread-sidebar.md` and `composer.md` cover most of the main screen.

If an area needs data that [`t3-code/seed.ts`](t3-code/seed.ts) does not make (three finished threads in one project), copy that file to your temporary folder, extend it, and pass it with `--seed`.

## 1. Start the copies

Run this yourself as a background command, and keep its task id. Testers never start servers.

```sh
node <this skill>/t3-code/rig.mjs <checkout> tester
```

Give one name per tester, such as `happy breaker` for two. It copies the checkout with its uncommitted edits, and starts one app and one hidden, signed-in browser per name. Agents in it are free recordings. The web app is built once, as users get it, and all copies serve that build. Add `--dev` for a web dev server in each copy when you need readable errors; it takes about twice the memory. Wait for `ALL READY`. Each `READY` line gives the command for that tester. A failure names the log to read.

Then open the changed screen yourself with each tester's command, and see the change there with the data it needs. If it is missing, fix the seed and start again. Delete `started` in each tester's folder after, so their clock starts with them.

The copies are frozen: a later edit in the checkout does not reach them. They share its installed packages, so do not run `vp i` in the checkout while a rig runs. `run_saved_check` cannot sign in to this app, so this pass and the repo's own tests take its place.

## 2. Add this to each tester's brief

Set SECONDS to the brief's time. Give the full paths of the doc pages.

> It already runs with sample data in its own hidden browser. What the app should do: DOC PAGES. The agent in this app is a slow recording: a turn takes about 30 seconds, and its replies do not match the question. That is not a bug. While it works, Enter steers the running turn and Cmd+Enter queues the message. Wait 3 seconds after you start a turn before you queue.
>
> Drive the app only with this command:
> ```
> COMMAND <<'J'
> page.getByRole('button',{name:/^Invoice totals,/}).click({button:'right'})
> page.getByRole('menuitem',{name:'Rename'}).click()
> J
> ```
> Each line is one Playwright action, without `await`. Send one action when you explore or when the next step depends on what you see. Send up to 10 together when you know the steps, and for things that disappear quickly, such as an undo message. The output shows what each action changed, then the screen as text, then the path of a screenshot. Look at the screenshot at least once per area: text does not show a broken layout.
>
> Save each problem as soon as you see it, then continue: `COMMAND --found "what is wrong, and the steps to repeat it"`
>
> You have SECONDS seconds from your first call. Start no servers, browsers or agents. Call `report_second_check` with folder CHECKOUT.

## 3. Repeat and compare

Repeat a finding with a tester's command. When the tester's time is up, delete `started` in its folder first.

To see the version from before the change:

```sh
node <this skill>/t3-code/rig.mjs <checkout> --ref <base commit> old
```

After fixes, stop the rig and start it again, because the copies are frozen. Then repeat the steps of each fixed problem.

## 4. Stop

When every tester has reported and every fix is checked, stop each rig with your harness's own stop for background tasks, which also ends its servers and browsers. Then run `rig.mjs --clean` to delete the copies. The logs, findings and last screenshot stay in the run folder.
