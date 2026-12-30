# Handoff

A build that starts in a fresh thread has its full attention on the build. The file is all it knows, so what is not in the file is lost.

1. Write `~/.link/handoffs/<project>-<feature>.md`:
   - **Goal:** the request in the user's own words, then the spec.
   - **Rules:** what must always stay true, written as [BUILD.md](BUILD.md) says. The build starts from these.
   - **Pick:** the version the user chose, each change they asked for, the reason, and what they rejected.
   - **Where:** the project folder, the branch, the prototype's folder, its address and its start command.
   - **Choices:** what you decided without the user, and any question still open.
   - **Steps:** empty. The build fills it.
2. Read the file as if you had never seen this thread. Add what you would have to ask.
3. Start the build with `create_threads`, one thread, which keeps this checkout. The user has asked for this thread. Prompt: "Use the `link` skill. Read `<full path of the file>`, then lead the work from step 2 to the PR." Without that tool, give the user the prompt to paste into a new session.
4. Reply with the new thread's link, and end your turn. Edit nothing after this: the new thread owns the checkout.

The new thread keeps the file current: each step with its proof, and what it saw. After a compaction or a restart, it reads the file first.
