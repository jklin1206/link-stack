#!/usr/bin/env node
// Prints what the user typed in Claude and Codex chats in the last days, one JSON line each. Read only.
// Usage: chats.mjs [days, default 7]
import { createReadStream, existsSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const days = Number(process.argv[2] ?? 7);
if (!(days > 0)) throw new Error("Give a number of days, for example: chats.mjs 7");
const since = Date.now() - days * 86_400_000;
const from = new Date(since).toISOString();
const LONGEST = 600;
// Test projects, and the folder where agents hand screen work to Codex.
const SKIPPED = /^(\/private)?\/(tmp|var\/folders)\/|\/\.cache\/codex-computer/;
// Messages that tools, other agents and schedules send in the user's place, and card answers, which decisions.mjs reads.
const NOT_TYPED = /^(<[a-z_-]+[ >]|\[T3 Code: |\[Request interrupted|This session is being continued|Delegated task node:|Background command completed|Update on pull request #|The thread you launched|Tool loaded\.|Base directory for this skill:|You are a \*\*worker\*\*|Weekly run:|Check-in: follow |The following is the Codex agent history|Picked version [A-D], |Decided “|Approved: |Change this in “)/;

const parse = (line) => { try { return JSON.parse(line); } catch { return undefined; } };
const textOf = (content) => typeof content === "string" ? content : (content ?? []).map(({ text }) => text ?? "").join("\n");

const READERS = {
  claude(line) {
    if (!line.includes('"type":"user"')) return undefined;
    const entry = parse(line);
    if (entry?.type !== "user" || entry.isSidechain || entry.isMeta) return undefined;
    const content = entry.message?.content;
    if (Array.isArray(content) && content.some(({ type }) => type === "tool_result")) return undefined;
    return { at: entry.timestamp, project: entry.cwd, id: entry.uuid, words: textOf(content) };
  },
  codex(line) {
    if (line.includes('"session_meta"')) return { project: parse(line)?.payload?.cwd };
    if (!line.includes('"UserMessage"') || !line.includes('"item_completed"')) return undefined;
    const entry = parse(line);
    const item = entry?.payload?.item;
    if (item?.type !== "UserMessage") return undefined;
    return { at: entry.timestamp, id: item.id, words: textOf(item.content) };
  },
};

async function recent(agent, folder) {
  if (!existsSync(folder)) return [];
  const names = (await readdir(folder, { recursive: true })).filter((name) => name.endsWith(".jsonl") && !name.includes("/subagents/"));
  const files = await Promise.all(names.map(async (name) => ({ agent, file: join(folder, name), changed: (await stat(join(folder, name))).mtimeMs })));
  return files.filter(({ changed }) => changed >= since);
}

async function read({ agent, file }) {
  const found = [];
  let project;
  for await (const line of createInterface({ input: createReadStream(file), crlfDelay: Infinity })) {
    const entry = READERS[agent](line);
    if (entry === undefined) continue;
    project ??= entry.project;
    if (project !== undefined && SKIPPED.test(project)) return [];
    const words = entry.words?.trim();
    if (!words || !(entry.at >= from) || NOT_TYPED.test(words)) continue;
    found.push({ at: entry.at, project, words: words.length > LONGEST ? `${words.slice(0, LONGEST)} […${words.length - LONGEST} more]` : words, session: file });
  }
  return found;
}

const claude = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
const codex = process.env.CODEX_HOME || join(homedir(), ".codex");
const files = (await Promise.all([recent("claude", join(claude, "projects")), recent("codex", join(codex, "sessions")), recent("codex", join(codex, "archived_sessions"))])).flat();
const known = new Map();
const queue = [...files];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let next = queue.pop(); next; next = queue.pop()) for (const entry of await read(next)) {
    // A resumed or forked chat copies earlier messages under new ids.
    const key = entry.words.length > 40 ? entry.words : `${entry.at} ${entry.words}`;
    if (!known.has(key)) known.set(key, entry);
  }
}));
const messages = [...known.values()].sort((a, b) => a.at.localeCompare(b.at));
console.log(`${messages.length} messages in ${new Set(messages.map(({ session }) => session)).size} chats in the last ${days} days`);
for (const message of messages) console.log(JSON.stringify(message));
