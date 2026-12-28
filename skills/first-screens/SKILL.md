---
name: first-screens
description: "Take an app or feature idea to a first shot of screens that needs little review: the user's flow per task first (screens, actions, fewest clicks), then screens built to the principles below, then the review loop. Use when starting a new app, screen set or feature, when mapping a client workflow or user flow, when a first draft of UI is asked for, when the user asks for a big design change or dislikes the overall look, or asks for variants of an element."
---

# First screens

The first shot must already read as a senior product designer's work, and it is **minimal** from the first line of code: start from an empty screen, and let each element earn its place. Most AI-isms that cost review time are flow problems (extra screens, a feature twice, a long route), so the flow comes before any screen. The styling belongs to the client: keep its font, color and corners in one set of theme tokens, so a brand color changes in one place.

## Steps

| Step | Do | Done when |
|---|---|---|
| 1. Tasks | List every role and, per role, every task it does in the app, each from its trigger to "done" ("Admin assigns a request to a buyer"). | The list is MECE: no task appears twice, no role lacks a task, and the user agreed it. |
| 2. Flow | Per task, write a step table: step, screen, what the user sees, what the user does. Generate a Mermaid flowchart from the table (screens as nodes, actions as edges). Then cut: merge screens, remove steps, put the next action where the eye already is. | Every task has its shortest route, no screen exists without a task, and the user agreed the flow. |
| 3. First shot | Per screen, write its one job and the next action, then the few facts that action needs. That list is the screen: build it and nothing else. Then look at the reference screens for each screen type you will build ([`references/INDEX.md`](references/INDEX.md)). Build the screens of the agreed flow: HTML mockups for a new product, the real app when the work adds a feature to it. For each part you take from a reference, write one line: the problem it solves for this user. No line, no copy. For a new React app, take components from the library that `pick-ui-library` recommends, and write a new one only when none fits. An existing app keeps the components it already has. Give the app every behavior in the "Build with these" table of [`../ui-craft/APPLE.md`](../ui-craft/APPLE.md), without being asked. Apply every principle below by construction, with real content; `ui-craft` has the guide for each part. | Every element on screen traces to that list. Every principle passes on every screen, checked once at the end at the real width. Each default behavior that applies was seen working, with pointer and keyboard. The checker of `ui-casing` shows no problem. |
| 4. Review | Leave the app running and open in the T3 Code browser panel, run `break-it`, and call `submit_for_review`. Take the comments from the card or the chat, fix each one in order, and say what changed. | The user approved, and no comment is open. |

## Variants of one element

The user asks for variants in words ("3 options for this", "variants of the header"). Build the number asked, or 3 when none is given, each a clear choice on one axis (layout, density, emphasis or tone), with a 2–3 word name. Build them in the running app, each at its own address, and show them with `show_versions`, which takes 4 at most. For more than 4, use the picker in [`../prototype/SKILL.md`](../prototype/SKILL.md).

Variants of a whole page or of the whole app ("try the whole app darker, 3 ways") are directions: build them as the next section says, with the asked count.

## Directions before a big change

A big change is a request that changes the look or layout of more than one screen, or a taste complaint about the whole ("basic", "not elegant"). Before you change the app:

1. Pick the 1–2 screens that show the change most. Plan 4 directions, each a clear choice on one axis (for example density, layout or tone), not four shades of one idea.
2. Build every direction as real code in the running app, so the user plays with real data and clicks. Give each its own address, such as `?version=a`. Keep each direction's code in one place, so the losers delete cleanly. For a new product with no app yet, build the directions as HTML screens.
3. Show them with `show_versions`.

Done when the user picked. Then keep the picked code, delete the other directions and their addresses, and continue with step 4 of the Steps table. Small, local fixes skip this and go straight to the change.

## Principles

This stack follows Apple's design philosophy: read [`../ui-craft/APPLE.md`](../ui-craft/APPLE.md) before step 2 and test each screen against its first table.

- **Minimal.** The fewest elements that still let the user decide and act. Each fact shows once, in its plainest form: text before icon, icon before badge, space before box. Detail that the next action does not need sits one click away. A requirement is met by the flow, so it can share an element with others. What the decision needs stays: status, whose turn it is, and the surfaces that hold a dense table together.
- **Fewest clicks.** Every task takes the shortest route the flow allows. Defaults are pre-selected, the likely next action is the primary button, and nothing asks to confirm what can be undone.
- **Self-evident.** The UI explains itself: labels are nouns and verbs, never sentences about the UI. A tooltip is for a complex action only. A control that needs a sentence is redesigned.
- **Numbers speak.** A number shows with its unit and period, and its label. The screen states no sentence that restates a number shown, as on a Power BI dashboard.
- **MECE.** Each feature, screen, section and control exists once and does one job. Together they cover every task in the flow.
- **One focal point.** Each screen has one thing the eye lands on first: the headline number or the primary action.
- **Spacing.** Use the sizes, page widths and window widths in [`../ui-craft/LAYOUT.md`](../ui-craft/LAYOUT.md), and run its page check before you show a screen. Related items sit closer than unrelated ones, so space shows the groups instead of borders and boxes.
- **Typography.** A few sizes and two weights. Hierarchy comes from size and weight, never from more colours.
- **Colour.** Neutrals carry the screen. One accent marks the primary action and the state that needs attention.
- **Real content.** Real names, numbers, dates and statuses from the client's domain, at real lengths. No lorem ipsum, no "Item 1".
- **Details.** Aligned edges, tabular numbers, consistent radii and icon sizes, and designed empty, loading and error states.
- **Motion.** Only where it shows cause and effect (an item moves to where it went), short and eased.

The last seven come from Griffin Wooldridge, "How to Make AI-Generated UI Look Expensive (7 Fixes)" (YouTube `eQ74n4huAcA`): focal point, spacing, typography, colour, real content, details, motion.
