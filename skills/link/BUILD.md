# Build

A step is **proven** when you did its proof on the real thing, after the last edit that could affect it, and saw the expected result. Reading the code proves nothing. Neither does a passing build, or a passing test that replaces the changed part, or what it depends on, with a mock.

## Check the checks

A check that cannot fail proves nothing. Before your first edit, read the project's scripts, git hooks and CI, and confirm that:

- the hooks the project defines are installed in this clone,
- lint, type check and tests stop on an error: no `|| true`, no `continue-on-error`,
- CI runs the tests the project has, the end-to-end ones too.

**New project:** make these the first step, before any feature: format, lint, strict types and one end-to-end test, with the same commands locally and in CI.

**Existing project:** put each gap on the review card, with the fix you suggest, and change nothing until the user agrees. Then add `<date> · <repo> · <gaps, or "none">` to `~/.link/project-checks.md`. When the repo has a line there and its hooks and CI have not changed since, skip this section.

## Write the steps

Copy the project folder to a new temporary folder before your first edit (`cp -cR` is fast on a Mac). This is the **old version**: it shows if a bug is new. In a `link` checkout skip the copy, because `break-it` can start any commit (its `T3-CODE.md`).

Read the request and the code it touches. Then write 2 to 7 steps in your task list, or in a message if you have none, so the user sees them in the thread. Write each one as `<what the user can do after it> · Proof: <action> → <expected result>`.

- Each step is a thin slice that works on its own, through every layer it needs. Put the riskiest one first.
- A proof is something you do and see: clicks and typing in the running app, a command and its output, a query and its rows. Write the exact expected value, from the request and the data, before you build.
- For a bug, the first step's proof is the bug itself. See it fail before you change anything.

Done when every sentence of the request belongs to a step.

## Build and prove, one step at a time

One edit holds one step. While you prove a step, the code of the next one does not exist yet. This holds for small steps too: a proof is worth most when only one thing changed.

For each step, in order:

1. Build this step.
2. Lint and type check the files you changed. Then do its proof. If the result differs, fix the cause and do it again.
3. Repeat the proof of each earlier step that this edit could affect.
4. Mark the step complete, and say in one line what you saw. Then start the next one.

A step is **blocked** when two different fixes did not work, or when it needs something you do not have. Leave it open, and go on with the steps that do not depend on it.

Then add the steps that matter to the project's saved check. It runs under **Show** in **4. Check**.
