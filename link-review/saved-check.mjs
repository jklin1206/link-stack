// A project's own check: a path through the app that agents run again after each change. It lives in the
// project as .agents/skills/verify-<app>/SKILL.md, in one link-browser block. This file runs the block; the
// agent cannot report the result itself.
import { mkdtemp, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { fingerprint, ReviewError } from "./second-check.mjs";

const PLACES = [".agents/skills", ".claude/skills"];
const SCREENS = [{ name: "wide", width: 1280 }, { name: "narrow", width: 390 }];
const MAX_STEPS = 72;
// Codex stops waiting for a tool after a minute.
const TIME_LIMIT = 50_000;
const STEP_TIME = 4_000;
const KEYS = /^(Tab|Shift\+Tab|Space|Enter|Escape|[0-9]|Arrow(Left|Right|Up|Down))$/;

const FORMAT = `Write .agents/skills/verify-<app>/SKILL.md in the project folder:

---
name: verify-<app>
description: Check <the main things a user does> in <app>.
---

Say how to start the app, what the check covers and what it leaves out. Then add one block:

\`\`\`link-browser
{"path":"index.html","steps":[
  {"see":"Purchase orders"},
  {"fill":"Search supplier","value":"Acme"},
  {"see":"1 order"},
  {"click":"Clear"},
  {"input":"Search supplier","value":""},
  {"click":"PO-1042"},
  {"see":"Ships on Friday"},
  {"reload":true},
  {"see":"Ships on Friday"},
  {"back":true},
  {"see":"Purchase orders"}
]}
\`\`\`

path is the part of the address after the port. Steps run in order, 2 to ${MAX_STEPS}. Text must match in full.
- {"see":"text"} is visible. {"hidden":"text"} is not visible.
- {"click":"name"} presses a button, link, tab, checkbox or label.
- {"fill":"field","value":"text"} types into a field, found by its label or placeholder. {"input":"field","value":"text"} checks what the field holds.
- {"select":"field","value":"option"} picks an option.
- {"keyboard":"name","value":"Enter"} moves to a control with Tab and presses the key.
- {"reload":true} loads the page again, to check that something is still there. {"back":true} presses Back in the browser.
- Add "width":1280 or "width":390 to a step that only one screen size has.
A page or panel that scrolls sideways fails the check, except tables and code. For an area that must scroll sideways, such as a board, add "sideways":"<CSS selector>" next to path.
Start with see. End with see, input or hidden, after at least one action. Open a record or page once as the example ends: click it, see a text that only it has, reload, see the same text, go back, see the screen it came from. When that fails, the opened screen needs its own address; fix the app. Cover the main things a user does, and check the result of each action, not only that a page opened. Every run starts with an empty browser and the check runs four times, so it must not depend on an earlier run: undo what it adds. Use no secrets and no real transactions.`;

const problem = (message) => new ReviewError(`${message}\n\n${FORMAT}`);

function readStep(raw, index) {
  const { width, value, ...rest } = raw ?? {};
  const [[action, name] = [], ...extra] = Object.entries(rest);
  const bad = (why) => problem(`Step ${index + 1} ${why}.`);
  if (["reload", "back"].includes(action) && name === true && value === undefined && extra.length === 0 && width === undefined) return { action, name: action === "back" ? "in the browser" : "the page" };
  if (extra.length > 0 || typeof name !== "string" || !name.trim()) throw bad("needs exactly one action with a text");
  if (width !== undefined && !SCREENS.some((screen) => screen.width === width)) throw bad("has a width that is not 1280 or 390");
  if (["see", "hidden", "click"].includes(action)) {
    if (value !== undefined) throw bad(`has a value, but ${action} takes none`);
  } else if (["fill", "input", "select", "keyboard"].includes(action)) {
    if (typeof value !== "string") throw bad(`needs a value for ${action}`);
    if (action === "keyboard" && !KEYS.test(value)) throw bad(`has a key that is not allowed: ${value}`);
  } else throw bad(`has an unknown action: ${action}`);
  return { action, name, value, width };
}

function keepsPlace(steps) {
  const isSee = (step) => step?.action === "see";
  return steps.some((step, reload) => {
    const [opened, kept, back, before] = [steps[reload - 1], steps[reload + 1], steps[reload + 2], steps[reload + 3]];
    if (step.action !== "reload" || !isSee(opened) || !isSee(kept) || back?.action !== "back" || !isSee(before)) return false;
    const last = steps.slice(0, reload).findLast(({ action }) => !["see", "hidden", "input"].includes(action));
    return ["click", "keyboard"].includes(last?.action) && opened.name === kept.name && before.name !== kept.name;
  });
}

export function readBlock(content) {
  const blocks = [...content.matchAll(/^```link-browser\s*\n([\s\S]*?)^```\s*$/gm)];
  if (blocks.length !== 1) return undefined;
  let plan;
  try {
    plan = JSON.parse(blocks[0][1]);
  } catch (error) {
    throw problem(`The link-browser block is not valid JSON: ${error.message}.`);
  }
  // Old Link called the path "file".
  const path = plan?.path ?? plan?.file;
  if (typeof path !== "string" || !Array.isArray(plan.steps) || plan.steps.length < 2 || plan.steps.length > MAX_STEPS) {
    throw problem(`The link-browser block needs a path and 2 to ${MAX_STEPS} steps.`);
  }
  const steps = plan.steps.map(readStep);
  for (const { width } of SCREENS) {
    const own = steps.filter((step) => !step.width || step.width === width);
    const acts = own.some(({ action }) => ["click", "fill", "select", "keyboard"].includes(action));
    if (own[0]?.action !== "see" || !acts || !["see", "input", "hidden"].includes(own.at(-1).action)) {
      throw problem(`At ${width} px the steps must start with see, do something, and end with see, input or hidden.`);
    }
    if (!keepsPlace(own)) {
      throw problem(`At ${width} px the steps never prove that reload and Back keep the place. Add these in a row: click something that opens, see a text that only it has, reload, see the same text, back, see a text of the screen it came from. Only when the app has no second screen, list the saved check as not_tested and say so.`);
    }
  }
  if (plan.sideways !== undefined && typeof plan.sideways !== "string") throw problem("sideways must be a CSS selector.");
  return { path, steps, sideways: plan.sideways };
}

async function findCheck(folder, name) {
  if (typeof folder !== "string" || !isAbsolute(folder) || !(await stat(folder).catch(() => undefined))?.isDirectory()) {
    throw new ReviewError("folder must be the absolute path of the project.");
  }
  const found = new Map();
  for (const place of PLACES) {
    for (const entry of await readdir(join(folder, place)).catch(() => [])) {
      const file = join(folder, place, entry, "SKILL.md");
      if (entry.startsWith("verify-") && !found.has(entry) && (await stat(file).catch(() => undefined))?.isFile()) found.set(entry, file);
    }
  }
  if (found.size === 0) throw problem("This project has no saved check yet.");
  if (name === undefined && found.size > 1) throw new ReviewError(`This project has more than one saved check. Pass name: ${[...found.keys()].join(", ")}.`);
  const chosen = name ?? [...found.keys()][0];
  if (!found.has(chosen)) throw problem(`There is no saved check named ${chosen}. This project has: ${[...found.keys()].join(", ")}.`);
  return { name: chosen, file: found.get(chosen) };
}

function localAddress(value, path) {
  const url = URL.parse(value);
  if (!/^https?:$/.test(url?.protocol) || !isLocal(url)) throw new ReviewError(`${value} is not a localhost address.`);
  const target = new URL(path, `${url.origin}/`);
  if (target.origin !== url.origin) throw new ReviewError(`${path} leaves the app.`);
  return target.href;
}
const isLocal = ({ hostname }) => ["localhost", "127.0.0.1", "[::1]"].includes(hostname) || hostname.endsWith(".localhost");

function locate(page, { action, name }) {
  const named = { name, exact: true };
  const field = () => page.getByLabel(name, { exact: true }).or(page.getByPlaceholder(name, { exact: true }));
  const text = page.getByText(name, { exact: true });
  const control = ["button", "link", "tab", "checkbox", "radio", "switch", "menuitem", "option", "separator"]
    .map((role) => page.getByRole(role, named))
    .reduce((all, next) => all.or(next));
  if (action === "see" || action === "hidden") return [text];
  if (action === "click") return [control, text];
  if (action === "keyboard") return [control.or(field())];
  return [field()];
}

// The first way of finding the target that gives one visible match.
async function find(page, step, until) {
  const ways = locate(page, step).map((way) => way.filter({ visible: true }));
  let seen = 0;
  do {
    for (const way of ways) {
      seen = await way.count();
      if (seen === 1 || (seen > 1 && step.action === "see")) return way.first();
      if (seen > 1) break;
    }
    await page.waitForTimeout(50);
  } while (Date.now() < until);
  throw new Error(seen > 1 ? `${seen} controls have this name` : "not found on the screen");
}

async function pressKey(page, target, key, engine) {
  const move = key === "Shift+Tab" ? key : "Tab";
  // Safari skips buttons and links with plain Tab.
  const press = engine === "WebKit" && process.platform === "darwin" ? `Alt+${move}` : move;
  for (let count = 0; count < 80; count++) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      if (key !== move) await page.keyboard.press(key);
      return;
    }
    await page.keyboard.press(press);
  }
  throw new Error("cannot be reached with Tab");
}

// True when a person cannot bring the text or control into view sideways.
const outside = (element) => {
  const box = () => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const text = range.getBoundingClientRect();
    return text.width > 0 ? text : element.getBoundingClientRect();
  };
  // A script can scroll these containers, a person cannot. So look before the scroll below.
  const { left, right } = box();
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    const edge = node.getBoundingClientRect();
    const overflow = getComputedStyle(node).overflowX;
    if (["auto", "scroll"].includes(overflow)) break;
    if (overflow !== "visible" && (left < edge.left - 1 || right > edge.right + 1)) return true;
  }
  element.scrollIntoView({ block: "center", inline: "nearest" });
  const now = box();
  // Text wider than the screen can still be read when its container scrolls.
  return now.right < 1 || now.left > innerWidth - 1 || (now.right - now.left <= innerWidth && (now.left < -1 || now.right > innerWidth + 1));
};

async function act(page, step, engine) {
  const { action, name, value } = step;
  const until = Date.now() + STEP_TIME;
  if (action === "reload") return void (await page.reload({ waitUntil: "load", timeout: 15_000 }));
  if (action === "back") {
    await page.goBack({ waitUntil: "load", timeout: 15_000 });
    if (!isLocal(new URL(page.url()))) throw new Error("left the app, because what opened has no address of its own");
    return;
  }
  if (action === "hidden") {
    const text = page.getByText(name, { exact: true }).filter({ visible: true });
    while ((await text.count()) > 0) {
      if (Date.now() > until) throw new Error("is still visible");
      await page.waitForTimeout(50);
    }
    return;
  }
  let target;
  let isOutside;
  do {
    target = await find(page, step, until);
    // It has no answer when the match goes away before it is measured.
    isOutside = await target.evaluate(outside, undefined, { timeout: 500 }).catch(() => undefined);
    if (isOutside === false) break;
    await page.waitForTimeout(50);
  } while (Date.now() < until);
  if (isOutside !== false) throw new Error(isOutside ? "is cut off at the side of the screen" : "not found on the screen");
  if (action === "click") await target.click();
  if (action === "fill") await target.fill(value);
  if (action === "fill") await target.blur();
  if (action === "select") await target.selectOption({ label: value });
  if (action === "keyboard") await pressKey(page, target, value, engine);
  if (action === "input") {
    while ((await target.inputValue()) !== value) {
      if (Date.now() > until) throw new Error(`holds “${await target.inputValue()}”`);
      await page.waitForTimeout(50);
    }
  }
}

// Runs in the page. How far something sticks out sideways: of the page, or of a panel inside it that then
// scrolls sideways. Tables and code may scroll, and so may the areas that the check names.
const tooWide = (sideways) => {
  const page = document.documentElement;
  if (page.scrollWidth > page.clientWidth + 1) return `the page is ${page.scrollWidth - page.clientWidth} px wider than the screen`;
  const free = ["table", "pre", "[role=grid]", "[role=table]", "[role=tablist]", ...(sideways ? [sideways] : [])].join(",");
  for (const panel of document.querySelectorAll("body *")) {
    if (!panel.clientWidth || panel.scrollWidth <= panel.clientWidth + 1 || panel.matches("input,textarea,select") || panel.closest(free)) continue;
    if (!["auto", "scroll"].includes(getComputedStyle(panel).overflowX)) continue;
    const edge = panel.getBoundingClientRect().left + panel.clientLeft + panel.clientWidth - panel.scrollLeft;
    const wide = [...panel.querySelectorAll("*")].find((child) => child.getBoundingClientRect().right > edge + 1 && !child.closest(free) && !child.querySelector(free));
    if (wide) return `“${(wide.innerText ?? "").trim().slice(0, 60) || wide.tagName.toLowerCase()}” is too wide for its panel, so the panel scrolls sideways`;
  }
};

const describe = ({ action, name, value }) => `${action} “${name}”${value === undefined ? "" : ` “${value}”`}`;

async function runScreen(browser, engine, screen, address, { steps, sideways }, shots) {
  const context = await browser.newContext({ viewport: { width: screen.width, height: 844 }, serviceWorkers: "block", acceptDownloads: true });
  // The check may use the app on this computer. It must not change anything outside it.
  await context.route((url) => !isLocal(url), (route) => (route.request().method() === "GET" ? route.continue() : route.abort()));
  const page = await context.newPage();
  page.setDefaultTimeout(STEP_TIME);
  let crash;
  page.on("pageerror", (error) => (crash ??= error.message.split("\n")[0].slice(0, 200)));
  const where = `${engine}, ${screen.name} (${screen.width} px)`;
  const own = steps.filter((step) => !step.width || step.width === screen.width);
  const fail = async (step, why) => {
    const shot = join(shots, `${engine}-${screen.width}.png`);
    await page.screenshot({ path: shot }).catch(() => undefined);
    return { where, step, why, shot };
  };
  try {
    const response = await page.goto(address, { waitUntil: "load", timeout: 15_000 }).catch(() => undefined);
    if (!response?.ok()) return await fail("Open the app", "the address does not answer");
    for (const step of own) {
      try {
        await act(page, step, engine);
      } catch (error) {
        return await fail(describe(step), crash ? `the page had an error: ${crash}` : error.message.split("\n")[0].slice(0, 200));
      }
      if (crash) return await fail(describe(step), `the page had an error: ${crash}`);
      const wide = await page.evaluate(tooWide, sideways);
      if (wide) return await fail(describe(step), wide);
    }
  } finally {
    await context.close().catch(() => undefined);
  }
}

export async function runSavedCheck({ folder, url, name }) {
  const check = await findCheck(folder, name);
  const plan = readBlock(await readFile(check.file, "utf8"));
  if (plan === undefined) {
    throw new ReviewError(`${check.file} has no link-browser block, so this tool cannot run it. Follow that skill yourself and list what you saw in checks.`);
  }
  const address = localAddress(url, plan.path);
  const files = await fingerprint(folder);
  const { mtimeMs } = await stat(check.file);
  const playwright = await import("playwright-core");
  const shots = await mkdtemp(join(tmpdir(), "link-saved-check-"));
  const ran = [];
  const missing = [];
  let failure;
  let reason;
  let browser;
  const stop = setTimeout(() => {
    failure ??= { where: ran.at(-1) ?? "Chromium", step: "All steps", why: "the check took longer than 50 seconds" };
    void browser?.close();
  }, TIME_LIMIT);
  try {
    for (const [engine, type] of [["Chromium", playwright.chromium], ["WebKit", playwright.webkit]]) {
      try {
        browser = await type.launch();
      } catch (error) {
        missing.push(engine);
        reason ??= error.message.split("\n")[0];
        continue;
      }
      for (const screen of SCREENS) {
        if (failure) break;
        ran.push(`${engine}, ${screen.name}`);
        const result = await runScreen(browser, engine, screen, address, plan, shots).catch((error) => ({ where: ran.at(-1), step: "All steps", why: error.message.split("\n")[0] }));
        failure ??= result;
      }
      await browser.close().catch(() => undefined);
      if (failure) break;
    }
  } finally {
    clearTimeout(stop);
  }
  if (ran.length === 0) throw new ReviewError(`No browser could start for the saved check: ${reason}. Test the work yourself, and list the saved check as not_tested.`);
  return { name: check.name, folder, files, steps: plan.steps.length, ran, missing, failure, written: mtimeMs > performance.timeOrigin };
}

export async function forCard({ folder, files, failure, ...check }) {
  const now = await fingerprint(folder);
  return { ...check, failure: failure && { where: failure.where, step: failure.step, why: failure.why }, files: !files || !now ? "unknown" : files === now ? "same" : "changed" };
}
