# Build

A part is **proven** when you used it in the real app after the last edit that could affect it, and saw the expected result. Reading the code, a passing build and a test full of mocks prove nothing.

## Plan

Before the first edit, copy the project folder to a temporary one (`cp -cR` is fast on a Mac). This **old version** shows later if a bug is new. In a `link` checkout skip the copy, because [T3-CODE.md](T3-CODE.md) can start any commit.

Write up to three **rules**: what must stay true whatever the user does, such as "saving and reopening never loses text". Take them from the request and from what would hurt the user most if it broke. Name a result the user can see, not how the code works. A change to looks or wording alone needs none. When you cannot tell what the right rule is, and a wrong guess would lose data or cost money, ask the user.

Write 2 to 7 parts in your task list, each as `<what the user can do> · Proof: <action> → <expected result>`. Each part works on its own. Put the riskiest first. For a bug, the first proof is seeing the bug itself.

Done when every sentence of the request belongs to a part, and every rule has a proof that tries to break it. For logic with many possible inputs, such as a conversion, a parser or a merge, that proof is a property test with the tool the repo has. Ask before you add a new one.

## Build one part at a time

For a hot path, or work that must scale, read [OPTIMIZE.md](OPTIMIZE.md) first.

1. Build the part, and nothing of the next one. Keep fetching and saving out of the component that draws the screen: it gets its data and actions as props, so each state can be shown with sample data. When the repo has its own pattern for this, follow that.
2. Lint and type check the files you changed, then do the proof. If the result differs, fix the cause and repeat.
3. Repeat any earlier proof this edit could affect.
4. Mark it complete, and say in one line what you saw.

When two different fixes did not work, or you need something you do not have, leave the part open and go on with the others.

Last, add the parts that matter to the project's saved check and run it with `run_saved_check`.

**New project:** set up format, lint, strict types and one end-to-end test before any feature, with the same commands locally and in CI.
