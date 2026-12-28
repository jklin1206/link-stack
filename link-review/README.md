# link-review

Three cards that agents show inside a T3 Code thread. They are an MCP App, so T3 Code needs no fork.

| Tool | When | The user can |
| --- | --- | --- |
| `ask_decision` | When a decision of the user's blocks the work and needs context, such as diagrams, screenshots or costs, or during a review queue. Basic questions use the agent's built-in question tool | Compare the options with their diagrams, press one, or write something else. A technical decision also shows where each part runs, numbered steps and one comparison table |
| `show_versions` | Before the build, to choose between 2 to 4 designs | Compare, try each one live, pick one, or ask for a mix |
| `submit_for_review` | After the build | Watch the replay, compare before and after, approve, or request a change |

The cards are for looking, not reading. A review card shows a title, what failed or was not tested, and the pictures; the replay comes first and plays by itself. Checks, testers and the summary are behind one button. One small line says what the design is based on; the `used` field behind it is required. The length limits in `server.mjs` keep agents short.

Versions are real code in the app, each at its own localhost address. The card holds pictures, not the live app: T3 Code runs a card without storage, cookies or an origin, and many apps do not start that way. **Try it live** opens the address in the browser. On the phone, T3 Code opens it through its own connection to the Mac.

T3 Code saves the card page with the thread, so the page carries its own pictures and video and works after a restart. T3 Code refuses a page over 5 MiB; `ffmpeg` shrinks the media to fit.

## Try it live

`live.mjs` is a small helper on `127.0.0.1:47432`. It runs the apps behind `show_versions` cards, so a version opens after the app stopped, the thread ended or the Mac restarted.

1. The agent passes the app's folder and start command. The helper starts the app on a free port and opens every version once. If one fails, the agent gets the reason and there is no card.
2. A press asks the helper for the version. It starts the app when needed, checks that the program on the port is the one it started, and checks that the page answers. A slow app shows "Starting…" and then opens by itself. If it cannot open, the card gives the reason in one line. On the phone the page that opens gives it, because the card there cannot reach the Mac. On the Mac, a card that fills the window closes that window, so the version is not hidden behind it.
3. The app stops after the user's answer. Otherwise it stops 2 hours after the last press, or after 8 hours when a browser is still connected. The next press starts it again.

The start command is saved in `~/.link/versions` and runs without the agent. Only programs with access to that folder can add one; a card and a web page can only name a saved card by its random ID. An answer deletes the command and the app's log. The helper runs what is in the folder at that moment, so keep each version there until the user answers. The app gets `PATH`, `PORT` and basic settings such as `HOME`, not the agent's other variables. The helper cannot be reached from the network.

```bash
node live.mjs install     # also after an update of live.mjs
node live.mjs uninstall   # stops the apps too, and keeps ~/.link/versions
```

`install` adds the login item `com.link-stack.live`. Without it, `show_versions` starts the helper itself, but then a restart of the Mac ends it. Cards from before version 0.11.0 keep their old button.

## Turn it on in T3 Code only

Add this to `~/.t3/userdata/settings.json`, or add the server in Settings → Tools. New threads get it, for every agent that T3 Code runs:

```json
"mcpServers": { "link-review": { "command": "/Users/you/.link-stack/link-review/server.mjs" } }
```

Switch it off in Settings → Tools.

## The card comes last

Agents write their text first, then show the card. Claude often writes more after a card even when told not to, so a `PostToolUse` hook in `~/.claude/settings.json` ends its turn when a card appears. Codex has only the wording in the tool descriptions.

## Test

```bash
node --test server.test.mjs live.test.mjs saved-check.test.mjs decisions.test.mjs
```

## Verification

The agent that builds the work tests it, fixes what fails and tests again before it calls `submit_for_review`. The user is needed once, at the end.

### Saved checks

Each app gets its own check, in the project as `.agents/skills/verify-<app>/SKILL.md`: a path through its main features. The first agent that changes the app writes it. Later agents run it again with `run_saved_check` and add the steps that prove their change. So a change that breaks something old shows up before the user sees the card. The idea comes from PStack and old Link, and old Link's checks run here unchanged.

- The tool clicks through the running app in fresh Chromium and WebKit browsers, 1280 and 390 px wide. An agent cannot report the result itself.
- A step fails when its text or control is missing, a value is wrong, the page has a script error, or the page or a panel scrolls sideways. Tables and code may scroll, and so may an area that the check names in `sideways`.
- After an edit the result is out of date. `submit_for_review` asks once for a new run, then the card says that the files changed.
- The card says when the agent wrote or changed the check in the same thread, because such a check proves less.
- The app must run at a localhost address. Requests that change something elsewhere are blocked. The check signs in only if its steps do.
- A run has 50 seconds, because Codex stops waiting after a minute.

It needs `playwright-core` and its Chromium and WebKit. Install them once: run `npm install` and then `npx playwright-core install chromium webkit`.

### Testers

`submit_for_review` refuses finished work that no other agent tested. The agent must name the size, and the card shows when it was small.

| `size` | Needs |
| --- | --- |
| `small` | Nothing. The card says "Small change, no tester" |
| `normal` | One report from an agent that used the app |
| `risky` | Two such reports, and one from an agent that reviewed the code |

When the app cannot run, a tester must find that out and report it; the card then says that the tester could not use the app. A report counts for one piece of work: a card with another title needs `replaces` to use it again. Outside T3 Code nobody can report, so the card appears and says that no other agent tested it.

The `break-it` skill says whom to send and what to tell them. Each calls `report_second_check` itself, and the card shows its own words.

- The server refuses a report from the thread that submits, and two reports from one agent. T3 Code starts one server per thread and gives it the thread ID, so an agent cannot choose it, and a Claude agent can test a Codex agent's work. Without T3 Code there is no ID, and every report is refused.
- A report stores one value for all project files. The card says when a tester tried an older state of the files. A commit does not count as a change.

Checks are in `~/.link/checks`.

## Decision log

`decisions.mjs [days]` collects the user's answers to the cards, and what they typed after a card, into `~/.link/decisions.jsonl`. It prints the recent ones. Each entry holds the choice, the versions it beat, the user's words and the session file. The `weekly-review` skill reads it.

The log is built from the Codex and Claude session files, because the card cannot write it quietly: T3 Code asks before each tool that writes. Entries stay after their session is deleted. Projects in temporary folders are left out. If you change a message in `card.html`, `decisions.test.mjs` fails until `decisions.mjs` understands it.
