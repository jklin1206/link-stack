#!/usr/bin/env node
// Prints every finding that testers saved, oldest first, one JSON line each. Read only.
// Usage: bugs.mjs [days that count as new, default 7]
import { existsSync } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const days = Number(process.argv[2] ?? 7);
if (!(days > 0)) throw new Error("Give a number of days, for example: bugs.mjs 7");
const since = Date.now() - days * 86_400_000;
const folder = join(homedir(), ".link", "checks");

const reports = [];
for (const name of existsSync(folder) ? await readdir(folder) : []) {
  if (!name.endsWith(".json")) continue;
  const path = join(folder, name);
  const [{ mtimeMs }, text] = await Promise.all([stat(path), readFile(path, "utf8")]);
  reports.push({ at: mtimeMs, ...JSON.parse(text) });
}
reports.sort((a, b) => a.at - b.at);

const lines = reports.flatMap(({ at, folder: project, role, findings }) =>
  findings.map(({ problem, severity }) => ({ at: new Date(at).toISOString().slice(0, 16), new: at >= since, project, role, severity, problem })));
console.log(`${lines.length} findings in ${reports.length} reports, ${lines.filter((line) => line.new).length} new in ${days} days`);
for (const line of lines) console.log(JSON.stringify(line));
