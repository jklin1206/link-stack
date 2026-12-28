#!/usr/bin/env node
// Collects the user's answers to the cards from the Codex and Claude session files into one log, then prints
// the recent ones. The card cannot write the log: T3 Code asks before each tool that writes.
// Usage: decisions.mjs [days, default 7] [--temp to include projects in temporary folders]
import { createReadStream, existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const CODEX_HOME = process.env.CODEX_HOME || join(homedir(), ".codex");
const CLAUDE_HOME = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
const LOG = process.env.LINK_DECISIONS || join(homedir(), ".link", "decisions.jsonl");
const TEMPORARY = /^(\/private)?\/(tmp|var\/folders)\//;

// These match the messages that card.html sends.
const ANSWERS = [
  ["pick", /^Picked version [A-D], “(?<choice>.+?)”, for “(?<title>.+?)”\.(?: Why: (?<words>[^]*?))? Keep only this version, as the normal screen\./],
  ["mix", /^For “(?<title>.+?)”: (?<words>[^]*?) Then show the versions again\.$/],
  ["decide", /^Decided “[A-D]\. (?<choice>.+?)” for “(?<title>.+?)”\. Go on with that\.$/],
  ["mix", /^For “(?<title>.+?)”, none of these: (?<words>[^]*)$/],
  // Older sessions and saved cards have the second wording.
  ["approve", /^Approved: (?<title>[^]+)\. (?:This approves only that change\. [^]*|Settle this thread\. Do nothing else\.)$/],
  ["change", /^Change this in “(?<title>.+?)”: (?<words>[^]*)$/],
];
// Not the user's words: the restart request, and notes that T3 Code and Codex add.
const IGNORED = /^(The app for “.+?” is not running\.|Background command completed|Delegated task node:|\[T3 Code: |<[a-z_-]+[ >])/;

export function readAnswer(message) {
  for (const [kind, pattern] of ANSWERS) {
    const match = pattern.exec(message);
    if (match) return { kind, ...match.groups };
  }
  return IGNORED.test(message) ? undefined : { kind: "reply", words: message };
}

// Most lines are large and irrelevant, so each reader looks before parsing.
const parse = (line) => {
  try {
    return JSON.parse(line);
  } catch {
    return undefined; // A session that is still open can end in half a line.
  }
};

const READERS = {
  codex(line) {
    if (line.includes('"session_meta"')) return { project: parse(line)?.payload?.cwd };
    if (!line.includes('"item_completed"') || !(line.includes('"link-review"') || line.includes('"UserMessage"'))) return undefined;
    const entry = parse(line);
    const item = entry?.payload?.item;
    if (item?.type === "McpToolCall" && item.server === "link-review") return { card: item.arguments };
    if (item?.type !== "UserMessage") return undefined;
    return { id: item.id, at: entry.timestamp, said: item.content.map(({ text }) => text ?? "").join("\n") };
  },
  claude(line) {
    if (!line.includes('"mcp__link-review__') && !line.includes('"type":"user"')) return undefined;
    const entry = parse(line);
    // Side chains are Claude's own helpers. Meta messages are notes that Claude Code adds.
    if (entry === undefined || entry.isSidechain || entry.isMeta) return undefined;
    const content = entry.message?.content;
    const parts = typeof content === "string" ? [{ type: "text", text: content }] : (content ?? []);
    if (entry.type === "assistant") {
      return { project: entry.cwd, card: parts.find(({ type, name }) => type === "tool_use" && name.startsWith("mcp__link-review__"))?.input };
    }
    if (entry.type !== "user" || parts.some(({ type }) => type === "tool_result")) return undefined;
    return { project: entry.cwd, id: entry.uuid, at: entry.timestamp, said: parts.map(({ text }) => text ?? "").join("\n") };
  },
};

export async function readSession({ file, agent }, { temporary = false } = {}) {
  const found = [];
  const cards = new Map();
  let project;
  let lastCard;
  for await (const line of createInterface({ input: createReadStream(file), crlfDelay: Infinity })) {
    const entry = READERS[agent](line);
    if (entry === undefined) continue;
    project ??= entry.project;
    if (!temporary && project !== undefined && TEMPORARY.test(project)) break;
    if (entry.card?.title) {
      cards.set(entry.card.title, entry.card);
      lastCard = entry.card.title;
    } else if (entry.said !== undefined && lastCard !== undefined) {
      const answer = readAnswer(entry.said.trim());
      if (answer === undefined || answer.words === "") continue;
      const title = answer.title ?? lastCard;
      const card = cards.get(title);
      found.push({
        id: entry.id,
        at: entry.at,
        project,
        ...answer,
        title,
        options: card?.versions?.map(({ name, difference }) => ({ name, difference })) ?? card?.options?.map(({ name, gives, costs }) => ({ name, gives, costs })),
        recommended: card?.recommended,
        session: file,
      });
    }
  }
  return found;
}

async function sessionFiles() {
  const folders = [
    { agent: "codex", folder: join(CODEX_HOME, "sessions") },
    { agent: "codex", folder: join(CODEX_HOME, "archived_sessions") },
    { agent: "claude", folder: join(CLAUDE_HOME, "projects") },
  ].filter(({ folder }) => existsSync(folder));
  const files = await Promise.all(folders.map(async ({ agent, folder }) => (await readdir(folder, { recursive: true })).map((name) => ({ agent, file: join(folder, name) }))));
  return files.flat().filter(({ file }) => file.endsWith(".jsonl"));
}

export async function updateLog(options) {
  const saved = existsSync(LOG) ? (await readFile(LOG, "utf8")).split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  const known = new Map(saved.map((entry) => [entry.id, entry]));
  for (const session of await sessionFiles()) {
    for (const entry of await readSession(session, options)) if (!known.has(entry.id)) known.set(entry.id, entry);
  }
  const all = [...known.values()].sort((a, b) => a.at.localeCompare(b.at));
  if (all.length > saved.length) {
    await mkdir(dirname(LOG), { recursive: true });
    await writeFile(`${LOG}.new`, all.map((entry) => `${JSON.stringify(entry)}\n`).join(""), { mode: 0o600 });
    await rename(`${LOG}.new`, LOG);
  }
  return { all, added: all.length - saved.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const days = Number(process.argv.slice(2).find((value) => !value.startsWith("--")) ?? 7);
  if (!(days > 0)) throw new Error("Give a number of days, for example: decisions.mjs 7");
  const { all, added } = await updateLog({ temporary: process.argv.includes("--temp") });
  const from = new Date(Date.now() - days * 86_400_000).toISOString();
  const recent = all.filter(({ at }) => at >= from);
  console.log(`${recent.length} in the last ${days} days, ${all.length} in all, ${added} new. Log: ${LOG}`);
  for (const entry of recent) console.log(JSON.stringify(entry));
}
