# Prototype

A prototype answers one question: does this work and feel right? It looks good, because a rough look hides a good idea. It stays shallow, because most of it is thrown away.

1. **Map the route.** Do steps 1 and 2 (Tasks and Flow) of `first-screens` for the tasks this work touches: who does what, on which screen, with the fewest clicks. Do not stop for agreement: the user sees the route in the versions. A change to one part of a screen needs only its one task.
2. **Look.** Open the pages of the reference screens that match in `~/.link-stack/skills/first-screens/references/INDEX.md`. Then look at Mobbin (it needs the user's login, so use the `codex-computer` skill outside Codex) and at two or three of the best real apps for this problem. When the right pattern is still not clear, run `ui-research` in place of that look at real apps, and build its recommendation as one of the versions. Keep the reason a detail works, not its look. If you cannot reach a source, say which.
3. **Choose 2 or 3 versions.** Each is a different answer in flow or interaction. Two that differ only in color or spacing are one version.
4. **Build them** from the app's own components, or from the library that `pick-ui-library` recommends when it has none. Take the way to diverge and the switcher's look from `~/.link-stack/skills/prototype/SKILL.md`. For the addresses, follow `show_versions`. Keep the versions in their own folder, and swap them into the running app through a separate dev config, so that no production file changes.

| Include | Leave for later |
| --- | --- |
| The main path, clickable from start to end | Edge cases, errors, permissions, phone width |
| Real names, numbers and text | A backend: use sample data |
| The motion that explains what happened, and a response to each press | Fine motion and visual polish |

5. **Walk the main path of each one yourself**, once. Then show them in the T3 Code browser panel with `show_versions`. Assume the user has forgotten the request. Before the versions, say in plain words which app and screen this is, what is annoying today and what the feature does, with one example. Ask the question without names you made up. Mark the part that differs on each screenshot. Say when each version wins, what it costs, and which one you recommend.
6. **Keep them running.** The user may look hours later. Before you stop, check that the address answers and that its server outlives your turn. As a subagent, your servers end with you: give the parent the start command.

Done when the user picked or mixed. Then delete the prototype code after the picked version is in the app.
