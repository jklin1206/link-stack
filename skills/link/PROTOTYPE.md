# Prototype

A prototype answers one question: does this work and feel right? It looks good, because a rough look hides a good idea. It stays shallow, because most of it is thrown away.

1. **Map the route.** Do step 1 (Flow) of `design` for the tasks this work touches: who does what, on which screen, with the fewest clicks. Do not stop for agreement: the user sees the route in the versions. A change to one part of a screen needs only its one task.
2. **Look.** Do step 2 (Real examples) of `design`. When its research gives a recommendation, build that as one of the versions.
3. **Choose 4 versions, always.** Each is a different answer in flow or interaction. Two that differ only in color or spacing are one version.
4. **Build them** as step 3 of `design` says, from the library or from the app's own components when it has them. Take the way to diverge and the switcher's look from `~/.link-stack/skills/design/prototype.md`. For the addresses, follow `show_versions`. Keep the versions in their own folder, and swap them into the running app through a separate dev config, so that no production file changes.

| Include | Leave for later |
| --- | --- |
| The main path, clickable from start to end | Edge cases, errors, permissions, phone width |
| Real names, numbers and text | A backend: use sample data |
| The motion that explains what happened, and a response to each press | Fine motion and visual polish |

5. **Walk the main path of each one yourself**, once. Then show them in the T3 Code browser panel with `show_versions`. Assume the user has forgotten the request. Before the versions, say in plain words which app and screen this is, what is annoying today and what the feature does, with one example. Ask the question without names you made up. Mark the part that differs on each screenshot. Say when each version wins, what it costs, and which one you recommend.
6. **Keep them running.** The user may look hours later. Before you stop, check that the address answers and that its server outlives your turn. As a subagent, your servers end with you: give the parent the start command.

Done when the user picked or mixed. Then delete the prototype code after the picked version is in the app.
