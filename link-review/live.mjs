#!/usr/bin/env node
import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, open, readdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createServer as createSocket } from "node:net";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execute = promisify(execFile);
const seconds = (name, fallback) => 1000 * Number(process.env[name] || fallback);
export const HOME = process.env.LINK_LIVE || join(homedir(), ".link", "versions");
export const PORT = Number(process.env.LINK_LIVE_PORT || 47432);
export const ORIGIN = `http://127.0.0.1:${PORT}`;
const NAME = "link-live";
const LABEL = "com.link-stack.live";
const START_LIMIT = seconds("LINK_LIVE_START", 90);
const KEEP = seconds("LINK_LIVE_KEEP", 2 * 3600);
const KEEP_IN_USE = seconds("LINK_LIVE_KEEP_IN_USE", 8 * 3600);
const SWEEP = seconds("LINK_LIVE_SWEEP", 30);
const QUICK = 1500;
const HUNG = 30_000;
const PASSED_ON = ["HOME", "USER", "LOGNAME", "SHELL", "LANG", "TMPDIR"];

const SETTLE = 15_000;
const ANSWERED = "This card was already answered, so its versions are closed.";

class CannotOpen extends Error {}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pick = (names, from) => Object.fromEntries(names.filter((name) => from[name] !== undefined).map((name) => [name, from[name]]));

async function writeSafely(path, value) {
  await mkdir(HOME, { recursive: true, mode: 0o700 });
  const next = `${path}.${randomUUID()}.new`;
  await writeFile(next, JSON.stringify(value), { mode: 0o600 });
  await rename(next, path);
}
async function readSaved(path, missing) {
  const text = await readFile(path, "utf8").catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  return text === undefined ? missing : JSON.parse(text);
}
const cardFile = (id) => join(HOME, `${id}.json`);
export const logFile = (id, app) => join(HOME, `${id}.${app}.log`);
export const saveCard = (card) => writeSafely(cardFile(card.id), card);
export async function readCard(id) {
  return readSaved(cardFile(id), null);
}

export async function savedCards() {
  const names = await readdir(HOME).catch(() => []);
  const cards = await Promise.all(names.filter((name) => /^[0-9a-f-]{36}\.json$/.test(name)).map((name) => readCard(name.slice(0, -5))));
  return cards.filter(Boolean);
}

async function processes() {
  const list = (...options) => execute("/bin/ps", options, { env: { LC_ALL: "C" }, maxBuffer: 256 * 1024 * 1024 });
  const [plain, full] = await Promise.all([list("-ww", "-axo", "pid=,command="), list("-Eww", "-axo", "pid=,ppid=,pgid=,lstart=,command=")]);
  const commands = new Map(plain.stdout.split("\n").map((line) => /^\s*(\d+) (.*)$/.exec(line)).filter(Boolean).map(([, pid, command]) => [pid, command]));
  return full.stdout.split("\n").flatMap((line) => {
    const [, pid, parent, group, born, rest] = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+\s+\S+\s+\d+\s+[\d:]+\s+\d{4})\s+(.*)$/.exec(line) ?? [];
    if (!pid) return [];
    const command = commands.get(pid);
    const environment = command !== undefined && rest.startsWith(command) ? rest.slice(command.length) : "";
    return { pid: Number(pid), parent: Number(parent), group: Number(group), born: born.replace(/\s+/g, " "), mark: / LINK_VERSION_RUN=([0-9a-f-]{36})(?: |$)/.exec(environment)?.[1] };
  });
}

function family(run, all, groupIsOwn = false) {
  const known = new Map([run, ...(run.members ?? [])].map(({ pid, born }) => [pid, born]));
  const found = new Map(all.filter(({ pid, born, mark }) => (run.mark && mark === run.mark) || known.get(pid) === born).map((entry) => [entry.pid, entry]));
  if (groupIsOwn || [...found.values()].some(({ group }) => group === run.pid)) for (const entry of all) if (entry.group === run.pid) found.set(entry.pid, entry);
  for (let before = -1; before !== found.size;) {
    before = found.size;
    for (const entry of all) if (found.has(entry.parent)) found.set(entry.pid, entry);
  }
  return found;
}

async function isOrphanGroup(run, all, justExited) {
  const members = all.filter(({ group }) => group === run.pid);
  if (members.length === 0 || all.some(({ pid }) => pid === run.pid)) return false;
  if (justExited) return true;
  const { stdout } = await execute("/usr/sbin/lsof", ["-a", "-p", members.map(({ pid }) => pid).join(","), "-d", "cwd", "-Fn"]).catch(({ stdout }) => ({ stdout: stdout ?? "" }));
  const folders = stdout.split("\n").filter((line) => line.startsWith("n")).map((line) => line.slice(1));
  return folders.some((folder) => folder === run.folder || folder.startsWith(`${run.folder}/`));
}

async function onPort(port, state, host = "") {
  const { stdout } = await execute("/usr/sbin/lsof", ["-nP", `-iTCP${host && `@${host}`}:${port}`, `-sTCP:${state}`, "-t"]).catch((error) => {
    if (error.code === 1) return { stdout: "" };
    throw error;
  });
  return stdout.split("\n").filter(Boolean).map(Number);
}

async function isFree(port) {
  if ((await onPort(port, "LISTEN")).length > 0) return false;
  for (const host of ["127.0.0.1", "::1"]) {
    const free = await new Promise((resolve) => {
      const socket = createSocket().once("error", ({ code }) => resolve(code === "EADDRNOTAVAIL"));
      socket.listen(port, host, () => socket.close(() => resolve(true)));
    });
    if (!free) return false;
  }
  return true;
}

async function choosePort(preferred) {
  if (preferred && (await isFree(preferred))) return preferred;
  for (let tries = 0; tries < 20; tries++) {
    const port = await new Promise((resolve, reject) => {
      const socket = createSocket().once("error", reject);
      socket.listen(0, "127.0.0.1", () => {
        const { port } = socket.address();
        socket.close(() => resolve(port));
      });
    });
    if (await isFree(port)) return port;
  }
  throw new CannotOpen("No free port was found on the Mac.");
}

const isLocal = ({ hostname }) => ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
function sameApp(one, other) {
  const [first, second] = [new URL(one), new URL(other)];
  return isLocal(first) && first.port === second.port && first.protocol === second.protocol;
}

export function createLive() {
  const runs = new Map();
  const ports = new Map();
  const starting = new Map();
  const presses = new Map();
  const stopping = new WeakMap();
  const runsFile = join(HOME, "runs.json");
  let saving = Promise.resolve();
  const saveRuns = () => (saving = saving.catch(() => {}).then(() => writeSafely(runsFile, { runs: [...runs.values()], ports: [...ports] })));

  const isAlive = async (run) => (await processes()).some(({ pid, born }) => pid === run.pid && born === run.born);

  async function holder(run) {
    const pids = await onPort(run.port, "LISTEN");
    if (pids.length === 0) return "nobody";
    const own = family(run, await processes());
    return pids.every((pid) => own.has(pid)) ? "version" : "other";
  }

  async function remember(run) {
    run.members = [...family(run, await processes()).values()].map(({ pid, born }) => ({ pid, born }));
  }

  async function end(run, justExited) {
    const first = await processes();
    const members = family(run, first, await isOrphanGroup(run, first, justExited));
    const signal = (entries, name) => {
      for (const { pid } of entries) {
        try {
          process.kill(pid, name);
        } catch (error) {
          if (error.code !== "ESRCH") throw error;
        }
      }
    };
    const left = async () => {
      const all = await processes();
      for (const [pid, entry] of family(run, all)) members.set(pid, entry);
      return all.filter(({ pid, born }) => members.get(pid)?.born === born);
    };
    signal(members.values(), "SIGTERM");
    for (let waited = 0; waited < 5000 && (await left()).length > 0; waited += 200) await sleep(200);
    signal(await left(), "SIGKILL");
  }

  function stop(run, justExited) {
    if (!stopping.has(run)) {
      stopping.set(run, end(run, justExited).then(() => {
        if (runs.get(run.key) === run) runs.delete(run.key);
        return saveRuns();
      }).catch((error) => {
        stopping.delete(run);
        throw error;
      }));
    }
    return stopping.get(run);
  }

  async function launch(card, index) {
    const app = (await readCard(card.id))?.apps?.[index];
    if (!app) throw new CannotOpen(ANSWERED);
    if (!(await stat(app.folder).catch(() => undefined))?.isDirectory()) throw new CannotOpen("The files of this version were deleted.");
    const port = await choosePort(ports.get(`${card.id}.${index}`));
    const log = await open(logFile(card.id, index), "w", 0o600);
    const run = { key: `${card.id}.${index}`, port, mark: randomUUID(), folder: await realpath(app.folder) };
    touch(run);
    runs.set(run.key, run);
    try {
      await saveRuns();
      if (!(await readCard(card.id))?.apps) throw new CannotOpen(ANSWERED);
      const child = spawn("/bin/sh", ["-c", 'read -r go && exec /bin/sh -c "$1" </dev/null', "sh", app.command], {
        cwd: app.folder,
        detached: true,
        stdio: ["pipe", log.fd, log.fd],
        env: { LINK_VERSION_RUN: run.mark, ...pick(PASSED_ON, process.env), PATH: app.path, PORT: String(port), BROWSER: "none" },
      });
      await new Promise((resolve, reject) => child.once("spawn", resolve).once("error", reject));
      child.unref();
      run.pid = child.pid;
      child.once("exit", () => {
        run.exited = true;
        stop(run, true).catch(console.error);
      });
      child.stdin.on("error", () => {});
      run.born = (await processes()).find(({ pid }) => pid === run.pid)?.born;
      await saveRuns();
      child.stdin.end(stopping.has(run) ? "" : "go\n");
    } catch (error) {
      await stop(run);
      if (error instanceof CannotOpen) throw error;
      console.error(error);
      throw new CannotOpen("The app of this version could not be started.");
    } finally {
      await log.close();
    }
    const deadline = Date.now() + START_LIMIT;
    for (;;) {
      if (run.exited || run.born === undefined || stopping.has(run)) throw new CannotOpen("The app of this version stopped while it was starting.");
      const who = await holder(run);
      if (who === "version") break;
      if (who === "other" || Date.now() > deadline) {
        await stop(run);
        throw new CannotOpen(who === "other" ? "Another app took the port of this version." : `The app of this version did not start within ${START_LIMIT / 1000} seconds.`);
      }
      await sleep(200);
    }
    ports.set(run.key, port);
    await remember(run);
    await saveRuns();
    return run;
  }

  function touch(run) {
    run.until = Date.now() + KEEP;
    run.last = Date.now() + KEEP_IN_USE;
  }

  function startApp(card, index) {
    const key = `${card.id}.${index}`;
    if (!starting.has(key)) starting.set(key, launch(card, index).finally(() => starting.delete(key)));
    return starting.get(key);
  }

  async function runningApp(card, index) {
    const key = `${card.id}.${index}`;
    if (starting.has(key)) return starting.get(key);
    const run = runs.get(key);
    if (run && !stopping.has(run) && (await isAlive(run)) && (await holder(run)) === "version") {
      touch(run);
      await saveRuns();
      return run;
    }
    if (run) await stop(run);
    return startApp(card, index);
  }

  async function visit(url, signal) {
    let at = url;
    for (let hops = 0; ; hops++) {
      const response = await fetch(at, { signal, redirect: "manual" });
      await response.body?.cancel().catch(() => {});
      const next = response.status >= 300 && response.status < 400 && response.headers.get("location");
      if (!next || hops === 10) return response.ok && response.status !== 204 ? "ok" : response.status;
      at = new URL(next, at).href;
      if (!sameApp(at, url)) return "elsewhere";
    }
  }

  async function answers(url, limit) {
    let until = Date.now() + limit;
    let last;
    while (Date.now() < until) {
      const result = await visit(url, AbortSignal.timeout(until - Date.now())).catch(() => undefined);
      if (typeof result === "string") return result;
      if (result && last === undefined) until = Math.min(until, Date.now() + SETTLE);
      last = result ?? last;
      await sleep(300);
    }
    return last;
  }

  async function allowsFrame(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(SETTLE) }).catch(() => undefined);
    await response?.body?.cancel().catch(() => {});
    const parents = /frame-ancestors([^;,]*)/i.exec(response?.headers.get("content-security-policy") ?? "")?.[1].trim();
    return !response?.headers.has("x-frame-options") && (parents === undefined || parents === "*");
  }

  const address = (version, run) => Object.assign(new URL(version.url), { port: run.port }).href;

  async function othersAnswer(card, number, run) {
    const others = card.versions.filter((version, index) => index !== number && version.app === card.versions[number].app);
    const results = await Promise.all(others.map((version) => visit(address(version, run), AbortSignal.timeout(SETTLE)).catch(() => undefined)));
    return results.includes("ok");
  }

  async function openVersion(card, number) {
    const version = card.versions[number];
    const deadline = Date.now() + START_LIMIT;
    for (let fresh = false; ; fresh = true) {
      const run = await runningApp(card, version.app);
      const url = address(version, run);
      const result = await answers(url, fresh ? Math.max(5000, deadline - Date.now()) : Math.min(HUNG, START_LIMIT));
      if (result === "ok" && (await holder(run)) === "version") return { url, run };
      if (result === "elsewhere") throw new CannotOpen("The page of this version leads to another app.");
      if (typeof result === "number") throw new CannotOpen(`The app runs, but the page of this version gives error ${result}.`);
      if (fresh || (await othersAnswer(card, number, run))) throw new CannotOpen("The app of this version does not answer.");
      await stop(run);
    }
  }

  function press(card, number) {
    const key = `${card.id}.${number}`;
    const current = presses.get(key);
    if (current?.state === "starting") return current;
    const next = { state: "starting", page: `${ORIGIN}/open/${card.id}/${number}` };
    next.done = openVersion(card, number).then(
      async ({ url, run }) => Object.assign(next, { framed: await allowsFrame(url), state: "ready", url, run }),
      (error) => {
        if (!(error instanceof CannotOpen)) console.error(error);
        Object.assign(next, { state: "failed", why: error instanceof CannotOpen ? error.message : "The Mac could not start this version." });
      },
    );
    presses.set(key, next);
    return next;
  }

  async function pressed(card, number) {
    const now = press(card, number);
    await Promise.race([now.done, sleep(QUICK)]);
    return now;
  }

  async function current(card, number) {
    const last = presses.get(`${card.id}.${number}`);
    if (last?.state !== "ready") return last ?? press(card, number);
    if (!stopping.has(last.run) && (await holder(last.run)) === "version") return last;
    return { state: "failed", why: "The app of this version stopped again." };
  }

  async function stopCard(id) {
    const stopRuns = () => Promise.all([...runs.values()].filter(({ key }) => key.startsWith(`${id}.`)).map((run) => stop(run)));
    await stopRuns();
    for (const [key, work] of starting) if (key.startsWith(`${id}.`)) await work.catch(() => {});
    await stopRuns();
  }

  async function closeCard({ id, title, thread }) {
    await saveCard({ id, title, thread, closed: true });
    await finishClosed();
  }

  async function finishClosed() {
    const names = await readdir(HOME).catch(() => []);
    const logs = names.filter((name) => /^[0-9a-f-]{36}\.\d\.log$/.test(name));
    const ids = new Set([...runs.keys(), ...ports.keys(), ...presses.keys(), ...logs].map((name) => name.slice(0, 36)));
    for (const id of ids) {
      const open = await readCard(id).then((card) => card?.apps, (error) => {
        console.error(error);
        return true;
      });
      if (open) continue;
      await stopCard(id);
      for (const name of logs) if (name.startsWith(id)) await rm(join(HOME, name), { force: true });
      for (const kept of [presses, ports]) for (const key of kept.keys()) if (key.startsWith(`${id}.`)) kept.delete(key);
    }
    await saveRuns();
  }

  async function sweep() {
    await finishClosed();
    for (const run of [...runs.values()]) {
      if (starting.has(run.key)) continue;
      const now = Date.now();
      if (!(await isAlive(run))) {
        await stop(run);
        continue;
      }
      await remember(run);
      if (now > run.last || (now > run.until && (await onPort(run.port, "ESTABLISHED")).length === 0)) await stop(run);
    }
    await saveRuns();
  }

  async function load() {
    const saved = await readSaved(runsFile, {});
    for (const [key, port] of saved.ports ?? []) ports.set(key, port);
    for (const run of saved.runs ?? []) runs.set(run.key, run);
    for (const run of [...runs.values()]) if (!(await isAlive(run))) await stop(run);
    await finishClosed();
  }

  const stopAll = async () => {
    for (const run of [...runs.values()]) await stop(run);
  };
  return { pressed, current, closeCard, sweep, load, stopAll };
}

const escape = (value) => value.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
const page = (name, message, state) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(name)}</title>
<style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/24px -apple-system,system-ui,sans-serif;background:Canvas;color:CanvasText}main{max-width:28rem;padding:24px;text-align:center}h1{margin:0 0 8px;font-size:20px;line-height:28px}p{margin:0}button{margin-top:16px;min-height:44px;padding:0 16px;border:1px solid GrayText;border-radius:8px;background:none;color:inherit;font:inherit}[hidden]{display:none}</style>
<main><h1>${escape(name)}</h1><p role="status">${escape(message)}</p><button${state ? " hidden" : ""} onclick="location.reload()">Try again</button></main>
${state ? `<script>
const failed = (why) => { document.querySelector("p").textContent = why; document.querySelector("button").hidden = false; };
(async () => {
  for (;;) {
    await new Promise((done) => setTimeout(done, 500));
    const now = await fetch("${state}").then((response) => response.json()).catch(() => ({ state: "failed", why: "The Mac stopped answering." }));
    if (now.state === "ready") return location.replace(now.url);
    if (now.state === "failed") return failed(now.why);
  }
})();
</script>` : ""}</html>`;

// Link shows the live page inside its own window. No other site may frame it.
const LINK = "t3code: t3code-dev: http://localhost:* http://127.0.0.1:*";
const viewer = await readFile(new URL("./live.html", import.meta.url), "utf8");
const keys = await readFile(new URL("./keys.js", import.meta.url), "utf8");

export function serve(live, loaded) {
  const server = createServer(async (request, response) => {
    const reply = (status, type, body, more) => response.writeHead(status, {
      "content-type": type,
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      ...(!/^\/live\//.test(request.url) && { "x-frame-options": "DENY" }),
      ...(request.headers.origin === "null" && { "access-control-allow-origin": "null" }),
      ...more,
    }).end(body);
    const json = (value) => reply(200, "application/json", JSON.stringify(value));
    const html = (body) => reply(200, "text/html; charset=utf-8", body, { "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'" });
    try {
      await loaded;
      if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(request.headers.host)) return reply(403, "text/plain", "Forbidden");
      if (request.method === "GET" && request.url === "/health") return json({ name: NAME, pid: process.pid, home: HOME });
      if (request.method === "GET" && request.url === "/keys.js") return reply(200, "text/javascript", keys);
      const [, viewed] = /^\/live\/([0-9a-f-]{36})\/(?:\d|all)$/.exec(request.url) ?? [];
      if (viewed && request.method === "GET") {
        const card = await readCard(viewed);
        if (!card?.versions) return html(page("Try it live", card ? ANSWERED : "This Mac does not know this card."));
        const data = JSON.stringify({ id: viewed, title: card.title, names: card.versions.map(({ name }) => name) }).replaceAll("<", "\\u003c");
        return reply(200, "text/html; charset=utf-8", viewer.replace("__CARD__", () => data), { "content-security-policy": `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-src http://localhost:* http://127.0.0.1:* https://localhost:* https://127.0.0.1:*; frame-ancestors ${LINK}` });
      }
      const [, action, id, number] = /^\/(open|start|state|close)\/([0-9a-f-]{36})(?:\/(\d))?$/.exec(request.url) ?? [];
      const opens = action === "open" || action === "state";
      if (!action || request.method !== (opens ? "GET" : "POST")) return reply(404, "text/plain", "Not found");
      const card = await readCard(id);
      if (action === "close") {
        if (card?.versions) await live.closeCard(card);
        return json({ done: true });
      }
      const version = card?.versions?.[number];
      const missing = !card ? "This Mac does not know this card." : card.closed ? ANSWERED : !version ? "This card has no such version." : undefined;
      if (missing) return action === "open" ? html(page("Try it live", missing)) : json({ state: "failed", why: missing });
      const { done, run, ...now } = action === "state" ? await live.current(card, Number(number)) : await live.pressed(card, Number(number));
      if (action !== "open") return json({ ...now, run: now.state === "ready" ? run.pid : undefined, view: `http://${new URL(version.url).hostname}:${PORT}/live/${id}/` });
      if (now.state === "ready") return reply(302, "text/plain", "", { location: now.url });
      return html(now.state === "failed" ? page(version.name, now.why) : page(version.name, "Starting…", `/state/${id}/${number}`));
    } catch (error) {
      console.error(error);
      if (!response.headersSent) reply(500, "text/plain", "The helper failed.");
    }
  });
  return server;
}

export async function health() {
  const response = await fetch(`${ORIGIN}/health`, { signal: AbortSignal.timeout(2000) }).catch(() => undefined);
  if (!response) return undefined;
  const found = await response.json().catch(() => undefined);
  return found?.name === NAME ? found : { name: "other" };
}

export async function ensureHelper() {
  const own = Object.keys(process.env).filter((name) => name.startsWith("LINK_LIVE"));
  for (let tries = 0; tries < 50; tries++) {
    const found = await health();
    if (found) return found.name === NAME;
    if (tries === 0) spawn(process.execPath, [fileURLToPath(import.meta.url), "serve"], { detached: true, stdio: "ignore", env: pick(["PATH", ...PASSED_ON, ...own], process.env) }).unref();
    await sleep(200);
  }
  return false;
}

const plistFile = join(process.env.LINK_LIVE_AGENTS || join(homedir(), "Library", "LaunchAgents"), `${LABEL}.plist`);
const launchctl = (...args) => execute(process.env.LINK_LIVE_LAUNCHCTL || "/bin/launchctl", args);
const domain = `gui/${process.getuid()}`;

async function unload() {
  await launchctl("bootout", `${domain}/${LABEL}`).catch(() => {});
  const running = await health();
  if (!running) return;
  if (running.name !== NAME || running.home !== HOME || !(await onPort(PORT, "LISTEN", "127.0.0.1")).includes(running.pid)) throw new Error(`Another program uses port ${PORT}.`);
  process.kill(running.pid, "SIGTERM");
  for (let tries = 0; (await health())?.name === NAME; tries++) {
    if (tries === 25) throw new Error("The old helper did not stop.");
    await sleep(200);
  }
}

async function uninstall(live) {
  await unload();
  await rm(plistFile, { force: true });
  await live.load();
  await live.stopAll();
}

async function install(live) {
  const node = process.env.PATH.split(delimiter).map((folder) => join(folder, "node")).find(existsSync) ?? process.execPath;
  const own = pick(["LINK_LIVE", "LINK_LIVE_PORT"], process.env);
  const strings = (values) => values.map((value) => `<string>${escape(value)}</string>`).join("");
  const entries = Object.entries({ PATH: "/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin", ...own }).map(([key, value]) => `<key>${key}</key><string>${escape(value)}</string>`).join("");
  await unload();
  await mkdir(HOME, { recursive: true, mode: 0o700 });
  await writeFile(plistFile, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${LABEL}</string>
<key>ProgramArguments</key><array>${strings([node, fileURLToPath(import.meta.url), "serve", "--wait"])}</array>
<key>EnvironmentVariables</key><dict>${entries}</dict>
<key>RunAtLoad</key><true/>
<key>KeepAlive</key><true/>
<key>AbandonProcessGroup</key><true/>
<key>StandardOutPath</key><string>${escape(join(HOME, "helper.log"))}</string>
<key>StandardErrorPath</key><string>${escape(join(HOME, "helper.log"))}</string>
</dict></plist>
`);
  try {
    await launchctl("bootstrap", domain, plistFile);
    for (let tries = 0; (await health())?.name !== NAME; tries++) {
      if (tries === 50) throw new Error(`The helper does not answer on ${ORIGIN}.`);
      await sleep(200);
    }
  } catch (error) {
    await uninstall(live);
    throw error;
  }
}

async function main([command, option]) {
  const live = createLive();
  if (command === "install") return install(live);
  if (command === "uninstall") return uninstall(live);
  if (command !== "serve") throw new Error("Use live.mjs serve, install or uninstall.");
  let ready;
  const server = serve(live, new Promise((resolve) => (ready = resolve)));
  server.on("error", (error) => {
    if (error.code !== "EADDRINUSE" || option !== "--wait") throw error;
    setTimeout(() => server.listen(PORT, "127.0.0.1"), 10_000);
  });
  server.on("listening", async () => {
    await live.load();
    ready();
    for (;;) {
      await sleep(SWEEP);
      await live.sweep().catch(console.error);
    }
  });
  server.listen(PORT, "127.0.0.1");
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) await main(process.argv.slice(2));
