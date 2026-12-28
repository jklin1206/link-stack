---
name: codex-computer
description: Do anything on this Mac's screen - desktop apps, websites that need the person's logins, System Settings, Finder, forms, portals, trainings - by handing it to Codex computer use in a Herdr terminal, as its lead agent. Use for any computer/GUI task when you are not Codex; Codex uses its own computer use directly.
---

# Codex computer use, led from any agent

Codex computer use runs in a Herdr terminal named `computer` (one Codex session, so session approvals carry over). You are its lead: you send tasks, answer its prompts by the policy below, and check its reports. It needs Codex with computer use, and the Herdr command `hc`. Without them, ask the person to do the step.

1. **Prefer a CLI or API** when one does the job (git, gh, a connector, a file). Use the screen only when there is none.
2. **Send one task** with what done looks like and what must not change:
   ```sh
   ~/.claude/skills/codex-computer/run.sh "In Outlook, find the latest email from Sam about the invoice and list its attachment names. Read only: do not reply or move anything."
   ```
   It waits (up to 10 min) and prints Codex's report.
3. **Exit 3 = a prompt.** Read it in the printed screen, decide by the policy, then `run.sh answer <option number>`. It keeps waiting and prints the next prompt or the report.
4. **Exit 4 = still working.** `run.sh wait`; `run.sh screen` shows where it is.
5. **Check the report** against the task. Tell the person what Codex saw, what it did, and every prompt you answered.

## Answering prompts

| Prompt | Answer |
| --- | --- |
| Use an everyday app the task needs (browser, Outlook, Teams, Slack, Office, Finder, Preview, Notes, Calendar, Calculator, Herdr, a work portal in the browser) | `3` Always allow |
| Use any other app the task needs | `2` Allow for this session |
| Use an app the task doesn't need | `4` Cancel, and say why in the report |
| Password managers, Keychain Access, banking or payment apps, System Settings privacy/security panes, Terminal | `4` Cancel. Ask the person. |
| An action that sends, submits, publishes, pays, buys, deletes, or changes accounts or permissions | Allow only if the person's task asked for exactly that action. Otherwise cancel (`esc`-type option) and ask the person. |
| Codex asks a question about the task | Answer from the person's request if it says; otherwise ask the person. |
| Shell command or file write outside `~/.cache/codex-computer` | Allow once if it serves the task and changes nothing outside it; else cancel. |

When unsure, cancel and ask. Never type passwords or one-time codes yourself: ask the person to enter them in the app.
