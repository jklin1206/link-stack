---
name: council
description: "Trigger this if the user says 'council'."
---

# Council

Models from different companies miss different things. The value is in where they split, so keep them apart until all have answered.

1. **Say what is judged:** a diff, a plan or a decision, in one sentence, with what a good answer must decide. For code, first fix the problems you know and run the project's checks.
2. **Send the seats.** Read `orchestrator_capabilities`, then start one read-only `delegate_task` per company that can run, at the same time, with its strongest model at high effort. Today that is Claude and Codex. Use the models the user names instead. Give each the same brief: the goal, the full path or diff, the limits, and nothing of your own opinion. Ask for the problems that matter, each with its proof (file and line, or the fact it rests on), then its verdict. For a plan or a decision, ask also for the strongest case against it.
3. **Wait for all of them.** Edit nothing before. Then check each claim yourself, in the code or at the source. A claim you cannot confirm is marked so.
4. **Report:**

| Point | Claude | GPT | What I found |
| --- | --- | --- | --- |

   Your verdict comes first, in one or two sentences. Then where they agree, where they split and who is right, and what you could not settle. No scores.
5. **Code:** fix what is proven and serious, unless the user asked for an opinion only. Then send one second round to new delegates when a fix changed behavior. Two rounds at most. When fixes make the change much larger, stop and ask.

Done when every claim is confirmed, refuted or marked open. If only one company can run, say so: that is a second opinion, not a council.
