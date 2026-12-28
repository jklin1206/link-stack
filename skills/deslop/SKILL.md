---
name: deslop
description: Remove AI-generated code slop, and every code comment, from the current branch's diff against main. Use when the user says "deslop" or "no comments", or asks to clean up AI-written code before a PR.
category: Engineering
---

# Remove AI code slop

Check the diff against main and remove AI-generated slop introduced in the branch.

## Focus Areas

- Every comment the diff added (see No comments)
- Defensive checks or try/catch blocks that are abnormal for trusted code paths
- Casts to `any` used only to bypass type issues
- Deeply nested code that should be simplified with early returns
- Other patterns inconsistent with the file and surrounding codebase

## No comments

Delete every comment the diff added, `TODO` and commented-out code included. When you are not sure, delete it. Only these stay:

- Legal and license headers.
- Doc comments that define a public API.
- A quirk forced by outside software that we cannot change, and that you confirmed is still true.
- A link to the issue or spec that explains such a quirk.
- Directives a tool needs, such as `// prettier-ignore` or a shebang.

If the code is unclear without its comment, fix the code: a better name, a type, or a smaller function. If the comment excuses a workaround, fix the cause when it is in this diff, and report it when it is not.

`@ts-ignore`, `@ts-expect-error`, `eslint-disable` and the like are not needed directives when the rule catches real bugs. Fix what they hide, then remove them. If you cannot, keep the directive and report it.

## Guardrails

- Leave comments that were there before the diff.

- Keep behavior unchanged unless fixing a clear bug.
- Prefer minimal, focused edits over broad rewrites.
- Keep the final summary concise (1-3 sentences).
