#!/usr/bin/env node
// act.mjs <tester folder> <<'JS'              one Playwright action per line, 1 to 10 lines
// act.mjs <tester folder> --found "problem"   saves a finding with its time
import * as fs from "node:fs";
import { createRequire } from "node:module";
import { basename, join } from "node:path";

const [dir, flag, finding] = process.argv.slice(2);
const LIMIT_SECONDS = basename(dir).startsWith("breaker") ? 300 : basename(dir).startsWith("tester") ? 480 : 600;
const meta = JSON.parse(fs.readFileSync(join(dir, "meta.json"), "utf8"));
const started = join(dir, "started");
if (!fs.existsSync(started)) fs.writeFileSync(started, String(Date.now()));
const elapsed = () => Math.round((Date.now() - Number(fs.readFileSync(started, "utf8"))) / 1000);
const record = (file, value) => fs.appendFileSync(join(dir, file), `${JSON.stringify(value)}\n`);

if (flag === "--found") {
  record("found.jsonl", { seconds: elapsed(), finding });
  console.log(`Saved at ${elapsed()} s.`);
  process.exit();
}
if (elapsed() > LIMIT_SECONDS) {
  console.log("TIME IS UP. Send your final report now.");
  process.exit();
}
const lines = fs
  .readFileSync(0, "utf8")
  .split("\n")
  .map((line) => line.trim().replace(/^await /, "").replace(/;$/, ""))
  .filter((line) => line && !line.startsWith("//"));
if (lines.length === 0 || lines.length > 10) {
  console.log(`Send 1 to 10 actions. You sent ${lines.length}. Nothing ran.`);
  process.exit(1);
}

const { chromium } = createRequire(meta.playwright)("playwright-core");
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${meta.cdp}`);
const page = browser
  .contexts()
  .flatMap((context) => context.pages())
  .find((candidate) => candidate.url().startsWith(meta.url));
page.setDefaultTimeout(3000);
page.on("pageerror", (error) => console.log("PAGE ERROR", error.message.slice(0, 300)));

const read = async () => (await page.locator("body").ariaSnapshot()).split("\n");
const missing = (from, to) => {
  const left = [...to];
  return from.filter((line) => {
    const at = left.indexOf(line);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
};
let screen = await read();
let done = 0;
for (const line of lines) {
  let failure;
  try {
    await new Function("page", `return (${line})`)(page);
    done++;
  } catch (error) {
    failure = error.message.split("\n")[0];
  }
  await page.waitForTimeout(150);
  const now = await read();
  const changes = [
    ...missing(screen, now).map((text) => `  - ${text.trim()}`),
    ...missing(now, screen).map((text) => `  + ${text.trim()}`),
  ];
  screen = now;
  console.log(`> ${line}`);
  if (failure) console.log(`  FAILED: ${failure}`);
  console.log(changes.length ? changes.slice(0, 30).join("\n") : "  no visible change");
  if (failure) break;
}
const shot = join(dir, "last.png");
await page.screenshot({ path: shot });
console.log(`\nSCREEN NOW\n${screen.join("\n").slice(0, 9000)}`);
console.log(`\n${elapsed()} s of ${LIMIT_SECONDS} s used. Screenshot: ${shot}`);
record("calls.jsonl", { seconds: elapsed(), done, lines });
process.exit();
