// Runs inside a copy, from scripts/scenarios. Uses the free replay agent only.
import { makeState } from "./t3.ts";

const { state } = makeState(process.argv[2]!);
const project = await state.project("acme-orders", { "orders.csv": "id,total\n1,40\n2,38\n" });
const threads = [
  ["Supplier quotes", "Compare the three offers"],
  ["Late deliveries", "List what has not arrived"],
  ["Invoice totals", "Add up the sums"],
] as const;
await Promise.all(
  threads.map(([title, message]) =>
    state.thread({ project, title, messages: [message], model: "showcase" }),
  ),
);
process.exit(0);
