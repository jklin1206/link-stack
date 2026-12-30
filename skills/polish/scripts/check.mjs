#!/usr/bin/env node
import { execFile, execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const sinceAt = args.indexOf("--since");
const since = sinceAt < 0 ? undefined : args.splice(sinceAt, 2)[1];
const src = realpathSync(args[0] ?? "src");
const scripts = dirname(fileURLToPath(import.meta.url));
const git = (...rest) => execFileSync("git", ["-C", src, ...rest], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
const attempt = (...rest) => { try { return git(...rest).trim(); } catch { return undefined; } };
const top = attempt("rev-parse", "--show-toplevel");
const base = top && attempt("rev-parse", "--verify", "--end-of-options", `${since ?? "HEAD"}^{commit}`);
if (sinceAt >= 0 && !(since && base)) {
  console.error(!since ? "--since needs a git ref" : top ? `${since} is not a commit in this repository` : "--since needs a git repository");
  process.exit(2);
}
const inGit = Boolean(base);
const root = inGit ? realpathSync(top) : src;
const changed = new Map();
if (inGit) {
  const diff = (...rest) => git("diff", "--no-ext-diff", "--no-color", "--no-relative", "--submodule=short", "--diff-filter=ACMR", ...rest, base, "--", src);
  const patches = `\n${diff("-U0")}`.split("\ndiff --git ").slice(1);
  for (const [at, name] of diff("--name-only", "-z").split("\0").filter(Boolean).entries()) {
    const lines = new Set();
    for (const [, start, count] of patches[at].matchAll(/\n@@ .*? \+(\d+)(?:,(\d+))? @@/g)) for (let n = 0; n < Number(count ?? 1); n++) lines.add(Number(start) + n);
    changed.set(join(root, name), lines);
  }
  for (const name of git("ls-files", "-z", "--others", "--exclude-standard", "--full-name", src).split("\0").filter(Boolean)) changed.set(join(root, name), "all");
}

const groups = {
  Feel: ["interaction-states", "perceived-speed"],
  Motion: ["list-motion", "surface-morph", "text-motion", "chart-motion", "page-transitions"],
  Data: ["data-formatting", "date-craft", "table-behaviors"],
  "Screen size": ["responsive-strategy"],
  Words: ["typography-details", "ux-writing"],
};
const names = Object.entries(groups).flatMap(([group, list]) => list.map((name) => ({ group, name: `check-${name}.mjs` })));
const run = ({ group, name }) => new Promise((done) => execFile("node", [join(scripts, name), src, "--json"], { cwd: root, maxBuffer: 1 << 28, timeout: 55000 }, (_, stdout) => {
  try { done({ group, name, report: JSON.parse(stdout) }); } catch { done({ group, name }); }
}));
const library = join(homedir(), ".link-stack/ui-library/bin/ui.mjs");
const parts = existsSync(library) ? [new Promise((done) => execFile("node", [library, "check", src, "--json"], { maxBuffer: 1 << 28, timeout: 55000 }, (_, stdout) => {
  try { done({ group: "Parts", name: "ui.mjs check", report: { findings: JSON.parse(stdout).findings.map((one) => ({ ...one, file: join(src, one.file) })) } }); } catch { done({ group: "Parts", name: "ui.mjs check" }); }
}))] : [];
const place = (name) => [resolve(root, name), resolve(src, name)].find(existsSync);
let all = 0, mine = 0, shown;
for (const { group, name, report } of await Promise.all([...parts, ...names.map(run)])) {
  const list = report?.findings;
  if (!Array.isArray(list)) { console.log(`${name} gave no result`); process.exitCode = 2; continue; }
  const sure = list.filter((one) => one.sure);
  all += sure.length;
  const kept = sure.filter(({ file: at, line, rule }) => { const lines = inGit ? changed.get(place(at)) : "all"; return lines === "all" || lines?.has(line) || (lines && rule === "edited-part"); });
  mine += kept.length;
  if (kept.length && shown !== group) console.log(`\n## ${(shown = group)}\n`);
  for (const one of kept) console.log(`${place(one.file) ? `${relative(root, place(one.file))}:${one.line}` : one.file}  ${one.rule}  ${one.snippet ?? one.text ?? ""}\n    ${one.msg}`);
}
console.log(`\n${mine} ${inGit ? "on lines you changed" : "found, without git to compare with"}, ${all} in the whole app. ${names.length + parts.length} checkers, ${changed.size} changed files.`);
if (mine && !process.exitCode) process.exitCode = 1;
