import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { readAnswer } from "./decisions.mjs";

const SCRIPT = fileURLToPath(new URL("decisions.mjs", import.meta.url));
const at = new Date().toISOString();
const done = (item) => JSON.stringify({ timestamp: at, payload: { type: "item_completed", item } });
const says = (id, text) => done({ type: "UserMessage", id, content: [{ type: "text", text }] });
const shows = (title, more) => done({ type: "McpToolCall", server: "link-review", arguments: { title, ...more } });

function setup(t, cwd = "/Users/someone/shop") {
  const home = mkdtempSync(join(tmpdir(), "decisions-"));
  t.after(() => rmSync(home, { recursive: true }));
  mkdirSync(join(home, "sessions"));
  const session = join(home, "sessions", "a.jsonl");
  const log = join(home, "log.jsonl");
  return {
    session,
    write: (lines) => writeFileSync(session, [JSON.stringify({ type: "session_meta", payload: { cwd } }), ...lines].join("\n")),
    run: (...args) => execFileSync(process.execPath, [SCRIPT, ...args], { env: { ...process.env, CODEX_HOME: home, CLAUDE_CONFIG_DIR: home, LINK_DECISIONS: log }, encoding: "utf8" }),
    saved: () => readFileSync(log, "utf8").trim().split("\n").map((line) => JSON.parse(line)),
  };
}

test("every message the cards send is understood", () => {
  // Take the wording from the card, so a change there fails here.
  const card = readFileSync(new URL("card.html", import.meta.url), "utf8");
  const values = { "shown.letter": "B", "shown.name": "Lists", "chosen.letter": "B", "chosen.name": "Lists", "review.title": "Which?", "note.value.trim()": "Smaller." };
  const messages = [...card.matchAll(/answer\(\s*`((?:Picked|Decided|For|Approved|Change|The app)(?:[^`$]|\$\{(?:[^`{}]|`[^`]*`|\{[^}]*\})*\})*)`/g)].map(([, template]) =>
    template.replace(/\$\{reason \? .*?: ""\}/, " Why: Calmer.").replace(/\$\{([^}]+)\}/g, (_, name) => values[name] ?? assert.fail(name)));
  assert.deepEqual(messages.map((message) => ({ ...readAnswer(message) })).sort((a, b) => (a.kind ?? "").localeCompare(b.kind ?? "")), [
    { kind: "approve", title: "Which?" },
    { kind: "change", title: "Which?", words: "Smaller." },
    { kind: "decide", choice: "Lists", title: "Which?" },
    { kind: "mix", title: "Which?", words: "Smaller." },
    { kind: "mix", title: "Which?", words: "Smaller." },
    { kind: "pick", choice: "Lists", title: "Which?", words: "Calmer." },
  ]);
});

test("the log keeps the choice, what it beat and the reason, once, after the session is gone", (t) => {
  const { session, write, run, saved } = setup(t);
  const versions = [{ name: "Table", difference: "Dense.", url: "http://localhost:1" }, { name: "Lists", difference: "Calm." }];
  write([
    says("0", "Give me options"),
    shows("Which?", { versions, recommended: { name: "Table", why: "Fast." } }),
    says("1", "Picked version B, “Lists”, for “Which?”. Why: Calmer. Keep only this version, as the normal screen. Remove the rest."),
    says("2", "make the dates shorter"),
    says("3", "Background command completed (exit 143): npm run dev"),
    says("4", "<task-notification>\nDone"),
    says("5", "Delegated task node:delegated-task:1 in child thread thread:1 [completed]:\nNo defects."),
    says("6", "[T3 Code: the agent in T3 thread \"1\" sent this message, not the user.]\n\nCheck this."),
    '{"payload":{"type":"item_completed","item":{"type":"UserMessage"',
  ]);
  assert.match(run(), /^2 in the last 7 days, 2 in all, 2 new/);
  assert.match(run(), /2 in all, 0 new/);
  rmSync(session);
  assert.match(run(), /2 in all, 0 new/);
  const [pick, reply] = saved();
  assert.deepEqual([pick.kind, pick.choice, pick.words, pick.recommended.name, pick.project], ["pick", "Lists", "Calmer.", "Table", "/Users/someone/shop"]);
  assert.deepEqual(pick.options, [{ name: "Table", difference: "Dense." }, { name: "Lists", difference: "Calm." }]);
  assert.deepEqual([reply.kind, reply.title, reply.words], ["reply", "Which?", "make the dates shorter"]);
});

test("throwaway projects stay out unless asked for", (t) => {
  const { write, run } = setup(t, "/private/tmp/demo");
  write([shows("Which?"), says("1", "Approved: Which?. Settle this thread. Do nothing else.")]);
  assert.match(run(), /0 in all/);
  assert.match(run("--temp"), /1 in all/);
});

test("Claude sessions give the same log, without tool results, helpers and notes", (t) => {
  const { session, run, saved } = setup(t);
  const home = join(session, "..", "..");
  const line = (type, uuid, content, more) => JSON.stringify({ type, uuid, timestamp: at, cwd: "/Users/someone/shop", message: { content }, ...more });
  mkdirSync(join(home, "projects", "shop"), { recursive: true });
  writeFileSync(join(home, "projects", "shop", "a.jsonl"), [
    JSON.stringify({ type: "queue-operation", content: "Give me options" }),
    line("user", "0", "Give me options"),
    line("assistant", "1", [{ type: "tool_use", name: "mcp__link-review__show_versions", input: { title: "Which?", versions: [{ name: "Lists", difference: "Calm." }] } }]),
    line("user", "2", [{ type: "tool_result", content: "The user can see the versions." }]),
    line("user", "3", "A note", { isMeta: true }),
    line("user", "4", "A helper's task", { isSidechain: true }),
    line("user", "5", [{ type: "text", text: "Picked version A, “Lists”, for “Which?”. Keep only this version, as the normal screen." }]),
    line("user", "6", "make the dates shorter"),
  ].join("\n"));
  assert.match(run(), /2 in all, 2 new/);
  assert.deepEqual(saved().map(({ id, kind, project }) => [id, kind, project]), [["5", "pick", "/Users/someone/shop"], ["6", "reply", "/Users/someone/shop"]]);
});
