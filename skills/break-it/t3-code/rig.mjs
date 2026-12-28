#!/usr/bin/env node
// rig.mjs <checkout> [--ref <git ref>] [--seed <file>] [--dev] NAME...
// One frozen copy, server and signed-in hidden browser per NAME. Runs until it is stopped.
// The web app is built once and shared. --dev gives each copy a web dev server instead.
// rig.mjs --clean : deletes the copies of rigs that have stopped. Each start does this too.
import { spawn, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import { rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HERE = dirname(fileURLToPath(import.meta.url));
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { ref: { type: "string" }, seed: { type: "string" }, clean: { type: "boolean" }, dev: { type: "boolean" } },
});
const PREFIX = "verify-link-";
const TMP = fs.realpathSync(tmpdir());
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
};
const removeCopies = (run) =>
  Promise.all(
    fs
      .readdirSync(run, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry) => ["app", "home", "chrome"].map((part) => join(run, entry.name, part)))
      .map((path) => rm(path, { recursive: true, force: true, maxRetries: 3 })),
  );
// Most harnesses kill a stopped task before it can delete its copies.
const cleaned = Promise.all(
  fs
    .readdirSync(TMP)
    .filter((name) => name.startsWith(PREFIX))
    .map((name) => join(TMP, name))
    .filter((old) => {
      const pidFile = join(old, "rig.pid");
      return fs.existsSync(pidFile) && !alive(Number(fs.readFileSync(pidFile, "utf8")));
    })
    .map(removeCopies),
);
if (values.clean) {
  await cleaned;
  process.exit();
}
cleaned.catch((error) => console.warn(`WARNING: old copies remain: ${error.message}`));

const [checkoutArg, ...names] = positionals;
if (!checkoutArg || names.length === 0) {
  console.error("Usage: rig.mjs <checkout> [--ref <git ref>] [--seed <file>] [--dev] NAME...");
  process.exit(2);
}
const checkout = fs.realpathSync(checkoutArg);
const seed = resolve(values.seed ?? join(HERE, "seed.ts"));
if (!fs.existsSync(join(checkout, "scripts/scenarios/start-app.ts"))) {
  console.error(`${checkout} is not a T3 Code checkout.`);
  process.exit(2);
}

const run = fs.mkdtempSync(join(TMP, PREFIX));
fs.writeFileSync(join(run, "rig.pid"), String(process.pid));
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !/^(T3CODE|T3|VITE)_/.test(key)),
);
const children = new Set();
let stopping = false;
const stop = async (code) => {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill("SIGTERM");
  for (let i = 0; i < 80 && children.size > 0; i++) await sleep(100);
  for (const child of children) child.kill("SIGKILL");
  await removeCopies(run);
  process.exit(code);
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(signal, () => void stop(0));

const start = (command, args, options, log) => {
  const out = fs.openSync(log, "a");
  const child = spawn(command, args, { ...options, env: { ...env, ...options.env }, stdio: ["ignore", out, out] });
  fs.closeSync(out);
  children.add(child);
  const exit = new Promise((done) => {
    child.on("exit", (code) => done(code ?? 1));
    child.on("error", () => done(1));
  }).then((code) => {
    children.delete(child);
    return code;
  });
  return { child, exit };
};
const must = async (step, command, args, options, log) => {
  if ((await start(command, args, options, log).exit) !== 0)
    throw new Error(`${step} failed. Read ${log}`);
};

const SKIPPED = new Set([".git", ".t3", ".repos", "release"]);
const NOT_COPIED = new Set([".pnpm", ".vitest-cache", ".cache"]);
// clonefile copies a whole folder in one call; `cp -c` makes one call per file. The 1 keeps links as links.
const CLONE = `import ctypes,os,sys
c=ctypes.CDLL(None,use_errno=True)
src,dst=sys.argv[1:3]
for n in sys.argv[3:]:
    if c.clonefile(os.fsencode(os.path.join(src,n)),os.fsencode(os.path.join(dst,n)),1):
        sys.exit(n+": "+os.strerror(ctypes.get_errno()))`;

const copyCheckout = async (dir, log) => {
  const app = join(dir, "app");
  fs.mkdirSync(app);
  const entries = fs.readdirSync(checkout).filter((name) => !SKIPPED.has(name));
  const clone = (step, from, to, parts) => must(step, "python3", ["-c", CLONE, from, to, ...parts], {}, log);
  const modules = join(checkout, "node_modules");
  const store = join(modules, ".pnpm");
  if (fs.existsSync(store)) {
    // The package store is about 95% of the files and nothing writes to it, so copies share it.
    const own = fs.readdirSync(modules).filter((name) => !NOT_COPIED.has(name));
    await clone("Copy", checkout, app, entries.filter((name) => name !== "node_modules"));
    fs.mkdirSync(join(app, "node_modules"));
    await clone("Copy of node_modules", modules, join(app, "node_modules"), own);
    fs.symlinkSync(store, join(app, "node_modules/.pnpm"));
  } else await clone("Copy", checkout, app, entries);
  const secrets = ["-name", "node_modules", "-prune", "-o", "-name", ".env*", "!", "-name", "*.example"];
  await must("Removal of .env files", "find", [app, ...secrets, "-type", "f", "-exec", "rm", "{}", "+"], {}, log);
  if (values.ref) {
    const git = (...args) =>
      spawnSync("git", ["-C", checkout, ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
    const files = git("ls-files", "-z", "-co", "--exclude-standard").stdout.split("\0");
    for (const file of files) if (file) fs.rmSync(join(app, file), { force: true, recursive: true });
    const tar = join(dir, "ref.tar");
    const archive = git("archive", "--format=tar", "-o", tar, values.ref);
    if (archive.status !== 0) throw new Error(archive.stderr);
    await must("Unpack of the old version", "tar", ["-xf", tar, "-C", app], {}, log);
    fs.rmSync(tar);
  }
  // Recorded turns end in seconds. Slow ones leave time to queue, steer and stop.
  const replay = join(app, "apps/server/scripts/dev-replay-agent.ts");
  const source = fs.readFileSync(replay, "utf8");
  const slow = source
    .replace(/^const CHUNK_DELAY_MS = \d+;/m, "const CHUNK_DELAY_MS = 150;")
    .replace(/^const FRAME_DELAY_MS = \d+;/m, "const FRAME_DELAY_MS = 2000;");
  if (slow === source) console.warn("WARNING: could not slow the replay agent; its turns are short.");
  fs.writeFileSync(replay, slow);
  fs.copyFileSync(seed, join(app, "scripts/scenarios/verify-link-seed.ts"));
  return app;
};

// One build for all names: it needs about 5 GB for 10 seconds, so it ends before an app starts.
let built;
const build = async (app, log) => {
  const web = join(app, "apps/web");
  const options = { cwd: web, env: { T3CODE_SINGLE_ORIGIN_DEV: "1", T3CODE_WEB_SOURCEMAP: "0" } };
  await must("Build of the web app", process.execPath, [join(app, "node_modules/vite-plus/bin/vp"), "build"], options, log);
  return join(web, "dist");
};
const serveBuilt = (app, dist) => {
  const file = join(app, "apps/web/package.json");
  const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
  const parts = [process.execPath, join(HERE, "serve-built.mjs"), dist];
  manifest.scripts.dev = parts.map((part) => JSON.stringify(part)).join(" ");
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2));
};

const inUse = (port) =>
  new Promise((done) => {
    const socket = connect(port, "127.0.0.1");
    socket.on("connect", () => (socket.destroy(), done(true)));
    socket.on("error", () => done(false));
  });
let nextPort = 7100 + (process.pid % 200) * 10;
const freePort = async () => {
  while (await inUse(nextPort)) nextPort++;
  return nextPort++;
};

const open = async (name, web, cdp) => {
  const dir = join(run, name);
  const log = join(dir, "rig.log");
  fs.mkdirSync(dir);
  const app = await copyCheckout(dir, log);
  if (!values.dev) serveBuilt(app, await (built ??= build(app, log)));
  const home = join(dir, "home");
  const url = `http://127.0.0.1:${web}`;
  const node = process.execPath;
  const server = start(
    node,
    ["scripts/scenarios/start-app.ts", "web", home, "127.0.0.1", String(web)],
    { cwd: app },
    log,
  );
  let exited = false;
  void server.exit.then(() => (exited = true));
  const token = join(home, "browser-dev-token");
  // The web port opens before the server is ready; it writes this file when it is.
  const runtime = join(home, "userdata/server-runtime.json");
  for (let i = 0; !(fs.existsSync(runtime) && fs.existsSync(token) && (await inUse(web))); i++) {
    if (exited || i > 240) throw new Error(`${name}: the server did not start. Read ${log}`);
    await sleep(500);
  }
  const seeded = must(
    "Seed",
    node,
    ["scripts/scenarios/verify-link-seed.ts", home],
    { cwd: app },
    log,
  );
  seeded.catch(() => {}); // Awaited below; the browser can fail first.

  const playwright = join(app, "scripts/package.json");
  const { chromium } = createRequire(playwright)("playwright-core");
  const context = await chromium.launchPersistentContext(join(dir, "chrome"), {
    headless: true,
    viewport: { width: 1400, height: 900 },
    args: [`--remote-debugging-port=${cdp}`],
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
  });
  const page = context.pages()[0];
  await page.goto(`${url}/pair#token=${fs.readFileSync(token, "utf8")}`);
  // With --dev the first load compiles the app, so it runs while the seed does.
  await Promise.all([seeded, page.waitForURL((at) => at.pathname !== "/pair", { timeout: 60_000 })]);
  await page.goto(url);
  await page.getByRole("button", { name: "New thread", exact: true }).waitFor({ timeout: 60_000 });
  fs.writeFileSync(join(dir, "meta.json"), JSON.stringify({ url, cdp, playwright }));
  void server.exit.then(() => {
    if (!stopping) console.error(`${name}: the server stopped. Read ${log}`);
  });
  console.log(`READY ${name}: node ${join(HERE, "act.mjs")} ${dir}`);
};

console.log(`Run folder: ${run}`);
try {
  const ports = [];
  for (const name of names) {
    if (basename(name) !== name) throw new Error(`Bad name: ${name}`);
    ports.push([name, await freePort(), await freePort()]);
  }
  await Promise.all(ports.map((args) => open(...args)));
  console.log("ALL READY");
} catch (error) {
  console.error(String(error.message ?? error));
  await stop(1);
}
