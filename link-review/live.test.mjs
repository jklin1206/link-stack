import assert from "node:assert/strict";
import { execFile, execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { createServer as createSocket } from "node:net";
import { delimiter, join } from "node:path";
import { createInterface } from "node:readline";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright-core";

const here = fileURLToPath(new URL(".", import.meta.url));
const dir = mkdtempSync(join(here, ".test-"));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const shot = join(dir, "shot.png");
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=blue:s=400x300", "-frames:v", "1", shot]);
const APP = `import { createServer } from "node:http";
import { existsSync } from "node:fs";
if (existsSync("broken")) { console.error("Broken on purpose"); process.exit(1); }
setTimeout(() => createServer((request, response) => {
  response.setHeader("content-type", "text/html");
  response.statusCode = existsSync("error") ? 500 : 200;
  response.end("<h1>VERSION " + new URL(request.url, "http://x").searchParams.get("version") + "</h1>");
}).listen(process.env.PORT, "127.0.0.1"), existsSync("slow") ? 7000 : 0);`;

const freePort = async () => {
  const socket = createSocket().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const { port } = socket.address();
  await new Promise((done) => socket.close(done));
  return port;
};
const accepts = async (port) => fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false);
const until = async (check, limit = 15_000) => {
  for (const end = Date.now() + limit; Date.now() < end; await sleep(100)) if (await check()) return;
  assert.fail(`Timed out: ${check}`);
};
const cleanups = [];
after(async () => {
  for (const cleanup of cleanups.reverse()) await cleanup();
  rmSync(dir, { recursive: true, force: true });
});

let count = 0;
async function setup(more = {}) {
  const base = join(dir, String(++count));
  const folder = join(base, "app");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "app.mjs"), APP);
  const port = await freePort();
  const env = { ...process.env, LINK_LIVE: join(base, "versions"), LINK_LIVE_PORT: String(port), T3CODE_THREAD_ID: "builder", ...more };
  const origin = `http://127.0.0.1:${port}`;
  const health = () => fetch(`${origin}/health`).then((response) => response.json(), () => undefined);
  const rows = () => JSON.parse(existsSync(join(env.LINK_LIVE, "runs.json")) ? readFileSync(join(env.LINK_LIVE, "runs.json"), "utf8") : '{"runs":[]}').runs;
  const helper = async () => {
    const child = spawn(process.execPath, [join(here, "live.mjs"), "serve"], { env, stdio: "ignore" });
    await until(health);
    return child;
  };
  const stopHelper = async () => {
    const running = await health();
    if (running) process.kill(running.pid, "SIGKILL");
    await until(async () => !(await health()));
  };
  const stopApps = async () => {
    for (const { pid } of rows()) {
      try {
        process.kill(-pid, "SIGKILL");
      } catch {}
    }
    await until(async () => !(await Promise.all(rows().map((run) => accepts(run.port)))).includes(true));
  };
  cleanups.push(async () => {
    await stopHelper();
    await stopApps();
  });
  const connect = (thread = "builder") => {
    const child = spawn(process.execPath, [join(here, "server.mjs")], { stdio: ["pipe", "pipe", "inherit"], env: { ...env, T3CODE_THREAD_ID: thread } });
    cleanups.push(() => child.kill());
    const waiting = new Map();
    createInterface({ input: child.stdout }).on("line", (line) => {
      const message = JSON.parse(line);
      waiting.get(message.id)(message);
    });
    let id = 0;
    const call = (method, params) => new Promise((resolve) => {
      waiting.set(++id, resolve);
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
    return Object.assign(call, { end: () => child.kill() });
  };
  const start = { folder, command: "exec node app.mjs --port $PORT" };
  const version = (name) => ({ name, difference: "Denser.", shot, url: `http://127.0.0.1:4000/?version=${name}#/orders` });
  const show = async (call, input) => (await call("tools/call", { name: "show_versions", arguments: { title: "Which?", used: "table-behaviors", start, versions: [version("one"), version("two")], ...input } })).result;
  const card = async (call) => (await call("resources/read", { uri: "ui://link-review/card.html" })).result.contents[0];
  return { env, folder, origin, health, rows, helper, stopHelper, stopApps, connect, start, version, show, card };
}

async function frame({ text, _meta }, { engine = chromium, phone = false, displayMode = "inline", answerDelay = 0 } = {}) {
  const csp = `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src ${_meta.ui.csp.connectDomains.join(" ")}`;
  const context = JSON.stringify({ platform: phone ? "mobile" : "desktop", displayMode });
  const host = createServer(({ url }, response) => {
    response.setHeader("content-type", "text/html");
    if (url === "/card") return response.setHeader("content-security-policy", csp).end(text);
    response.end(`<iframe sandbox="allow-scripts allow-forms" src="/card" width="900" height="900"></iframe><script>
      window.sent = [];
      onmessage = ({ data, source }) => {
        if (!data.id) return;
        sent.push({ method: data.method, url: data.params.url, mode: data.params.mode, text: data.params.content?.[0].text, active: navigator.userActivation?.isActive });
        setTimeout(() => source.postMessage({ jsonrpc: "2.0", id: data.id, result: data.method === "ui/initialize" ? { hostContext: ${context} } : {} }, "*"), data.method === "ui/message" ? ${answerDelay} : 0);
      };</script>`);
  }).listen(0, "127.0.0.1");
  await once(host, "listening");
  const browser = await engine.launch();
  cleanups.push(async () => {
    await browser.close();
    host.closeAllConnections();
    host.close();
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  if (phone) await page.route(`${_meta.ui.csp.connectDomains[0]}/**`, (route) => route.abort("connectionrefused"));
  await page.goto(`http://127.0.0.1:${host.address().port}/`);
  const inside = page.frameLocator("iframe");
  const sent = (method) => page.evaluate((name) => window.sent.filter((entry) => entry.method === name), method);
  return {
    inside,
    sent,
    errors,
    status: () => inside.locator("#status").textContent(),
    enlarge: (letter) => inside.locator("#tabs button").nth(" ABCD".indexOf(letter)).click(),
    press: () => inside.getByRole("button", { name: "Try it live" }).click(),
    opened: async (total = 1) => {
      await until(async () => (await sent("ui/open-link")).length >= total);
      const link = (await sent("ui/open-link")).at(-1);
      assert.equal(link.active, true, "T3 Code opens a link only right after a press");
      const tab = await (await browser.newContext()).newPage();
      await tab.goto(link.url);
      return tab;
    },
  };
}
const inView = (tab) => (tab.url().includes("/live/") ? tab.frameLocator("section:not(.off) iframe") : tab);
const heading = (tab, name) => inView(tab).getByRole("heading", { name, exact: true }).waitFor({ timeout: 20_000 });

describe("Try it live", { concurrency: 6 }, () => {
test("a card holds its pictures, may reach only the helper, and is refused when its app cannot run alone", async () => {
  const { connect, show, card, start, version, origin, folder, env, rows } = await setup();
  const call = connect();
  const result = await show(call, { recommended: { name: "two", why: "Fast." } });
  assert.notEqual(result.isError, true, result.content[0].text);
  const page = await card(call);
  assert.deepEqual(page._meta.ui.csp, { connectDomains: [origin] });
  assert.ok(!page.text.includes(start.command) && !page.text.includes(folder));
  assert.equal(statSync(join(env.LINK_LIVE, `${result.structuredContent.reviewId}.json`)).mode & 0o777, 0o600);
  const refused = async (words, input) => {
    const { isError, content } = await show(call, input);
    assert.equal(isError, true);
    assert.match(content[0].text, words);
  };
  await refused(/2 to 4/, { versions: [version("one")] });
  await refused(/own name/, { versions: [version("one"), version("one")] });
  await refused(/not a localhost/, { versions: [version("one"), { ...version("two"), url: "https://example.com/" }] });
  await refused(/name of a version/, { recommended: { name: "three", why: "?" } });
  await refused(/apart from the port/, { versions: [{ ...version("one"), url: "http://127.0.0.1:4001/" }, { ...version("two"), url: "http://localhost:4002/" }] });
  await refused(/in start/, { start: undefined });
  await refused(/\$PORT/, { start: { folder, command: "node app.mjs" } });
  await refused(/temporary/, { start: { folder: "/private/tmp", command: start.command } });
  await refused(/not the absolute path/, { start: { folder: join(folder, "missing"), command: start.command } });
  const before = rows().length;
  writeFileSync(join(folder, "broken"), "");
  await refused(/stopped while it was starting[^]*Broken on purpose/, {});
  assert.equal(rows().length, before);
});

test("a press opens the exact version: running, stopped, after a restart of the Mac, and with its port taken", async () => {
  const { connect, show, card, rows, stopApps, stopHelper, helper } = await setup();
  const call = connect();
  await show(call);
  const mac = await frame(await card(call));
  call.end();
  await mac.enlarge("B");
  await mac.press();
  const tab = await mac.opened();
  await heading(tab, "VERSION two");
  assert.match(await tab.locator("section:not(.off) iframe").getAttribute("src"), /\?version=two#\/orders$/);

  const [{ port, pid }] = rows();
  await stopApps();
  await until(() => rows().length === 0);
  await mac.press();
  await heading(await mac.opened(2), "VERSION two");
  assert.equal(rows()[0].port, port);
  assert.notEqual(rows()[0].pid, pid);

  await stopHelper();
  await stopApps();
  const thief = createServer((_, response) => response.setHeader("content-type", "text/html").end("<h1>ANOTHER APP</h1>")).listen(port, "127.0.0.1");
  await once(thief, "listening");
  cleanups.push(() => (thief.closeAllConnections(), thief.close()));
  await helper();
  await mac.enlarge("A");
  await mac.press();
  await heading(await mac.opened(3), "VERSION one");
  assert.notEqual(rows()[0].port, port);
  assert.ok(await accepts(port));
  assert.deepEqual(await mac.sent("ui/message"), []);
  assert.deepEqual(mac.errors, []);
});

test("a card that fills the window steps aside for the version it opened, and an inline card or the phone's does not ask", async () => {
  const { connect, show, card } = await setup();
  const call = connect();
  await show(call);
  const page = await card(call);
  const asked = async (options) => {
    const view = await frame(page, options);
    await view.enlarge("A");
    await view.press();
    await view.opened();
    await sleep(300);
    return (await view.sent("ui/request-display-mode")).map(({ mode }) => mode);
  };
  assert.deepEqual(await asked({ displayMode: "fullscreen" }), ["inline"]);
  assert.deepEqual(await asked(), []);
  assert.deepEqual(await asked({ displayMode: "fullscreen", phone: true }), []);
});

test("versions that are separate apps start together, also with two presses at once", async () => {
  const { connect, show, start, version, stopApps, rows, origin } = await setup();
  const own = (name) => ({ ...version(name), start: { ...start, command: `${start.command} --name ${name}` } });
  for (let round = 0; round < 3; round++) {
    const { structuredContent, isError, content } = await show(connect(), { versions: [own("one"), own("two"), own("three")] });
    assert.notEqual(isError, true, content[0].text);
    assert.equal(rows().length, 3);
    await stopApps();
    await until(() => rows().length === 0);
    await Promise.all([0, 0, 1, 1].map((number) => fetch(`${origin}/start/${structuredContent.reviewId}/${number}`, { method: "POST" })));
    await until(() => rows().length === 2);
    await stopApps();
    await until(() => rows().length === 0);
  }
});

test("an answer while the app starts leaves nothing running", async () => {
  const { connect, show, folder, stopApps, rows, origin, env } = await setup();
  const id = (await show(connect())).structuredContent.reviewId;
  await stopApps();
  await until(() => rows().length === 0);
  writeFileSync(join(folder, "slow"), "");
  await fetch(`${origin}/start/${id}/0`, { method: "POST" });
  await fetch(`${origin}/close/${id}`, { method: "POST" });
  assert.equal(rows().length, 0);
  assert.equal(JSON.parse(readFileSync(join(env.LINK_LIVE, `${id}.json`), "utf8")).apps, undefined);
  assert.equal(existsSync(join(env.LINK_LIVE, `${id}.0.log`)), false);
  assert.match((await (await fetch(`${origin}/start/${id}/0`, { method: "POST" })).json()).why, /already answered/);
});

test("a slow app opens a page that waits for it, from one press", async () => {
  const { connect, show, card, folder, stopApps, rows } = await setup();
  const call = connect();
  await show(call);
  const mac = await frame(await card(call));
  await mac.enlarge("A");
  writeFileSync(join(folder, "slow"), "");
  await stopApps();
  await until(() => rows().length === 0);
  await mac.press();
  const tab = await mac.opened();
  assert.equal(await tab.locator("section:not(.off) p").textContent(), "Starting…");
  await heading(tab, "VERSION one");
  await until(async () => (await mac.status()) === "");
  assert.equal((await mac.sent("ui/open-link")).length, 1);
});

test("one press shows every version, and keys switch without losing what was typed", async () => {
  const { connect, show, card, version, folder, origin } = await setup();
  writeFileSync(join(folder, "app.mjs"), `import { createServer } from "node:http"; createServer(({ url }, response) => {
    if (url.includes("closed")) response.setHeader("x-frame-options", "DENY");
    response.setHeader("content-type", "text/html").end("<h1>VERSION " + new URL(url, "http://x").searchParams.get("version") + "</h1><input><script src='${origin}/keys.js'></script>");
  }).listen(process.env.PORT, "127.0.0.1");`);
  const call = connect();
  await show(call, { versions: ["one", "two", "three", "closed"].map(version) });
  const mac = await frame(await card(call), { displayMode: "fullscreen" });
  await mac.press();
  const tab = await mac.opened();
  for (const [index, name] of ["one", "two", "three"].entries()) await tab.frameLocator(`section:nth-of-type(${index + 1}) iframe`).getByRole("heading", { name: `VERSION ${name}` }).waitFor();
  await tab.getByRole("link", { name: "Open it alone" }).waitFor();
  assert.equal(await tab.locator("section.off").count(), 0);
  await tab.keyboard.press("ArrowRight");
  await heading(tab, "VERSION one");
  await inView(tab).getByRole("textbox").fill("kept");
  await inView(tab).getByRole("textbox").press("2");
  await heading(tab, "VERSION one");
  await inView(tab).getByRole("heading").click();
  await tab.keyboard.press("2");
  await heading(tab, "VERSION two");
  await tab.keyboard.press("ArrowLeft");
  await heading(tab, "VERSION one");
  assert.equal(await inView(tab).getByRole("textbox").inputValue(), "kept2");
  await tab.keyboard.press("0");
  assert.equal(await tab.locator("section.off").count(), 0);
});

test("finished work opens live inside Link, and closes only with its own answer", async () => {
  const { connect, show, card, version, start, origin, rows, stopApps } = await setup();
  const call = connect();
  await show(call);
  const submit = (more) => call("tools/call", { name: "submit_for_review", arguments: { title: "Done", size: "small", used: "no UI", checks: [{ label: "Works", result: "passed" }], ...more } });
  assert.match((await submit({ shots: [{ after: shot }] })).result.content[0].text, /open the app itself/);
  const shots = [{ after: shot, label: "Plain" }, { after: shot, label: "Home", url: version("one").url }, { after: shot, label: "List", url: version("two").url }];
  assert.match((await submit({ shots, start })).result.content[0].text, /Some pictures have no url/);
  const { result } = await submit({ shots, start, not_live: "The first is a drawing." });
  assert.equal(result.isError, undefined, result.content[0].text);
  const review = JSON.parse((await card(call)).text.match(/id="review">([^]*?)<\/script>/)[1]);
  assert.equal(review.live, origin);
  assert.deepEqual(review.shots.map(({ live }) => live), [undefined, 0, 1]);
  const page = await fetch(`${origin}/live/${review.id}/0`);
  assert.equal(page.headers.get("x-frame-options"), null);
  assert.match(page.headers.get("content-security-policy"), /frame-ancestors t3code: /);
  const link = createServer((_, response) => response.setHeader("content-type", "text/html").end(`<script>heard=[];onmessage=({data})=>heard.push(data)</script><iframe src="${origin}/live/${review.id}/0#link" width="900" height="600"></iframe>`)).listen(0, "127.0.0.1");
  await once(link, "listening");
  cleanups.push(() => link.close());
  const browser = await chromium.launch();
  cleanups.push(() => browser.close());
  const tab = await browser.newPage();
  await tab.goto(`http://127.0.0.1:${link.address().port}`);
  const inside = tab.frameLocator("iframe");
  await inside.frameLocator("section:not(.off) iframe").getByRole("heading", { name: "VERSION one" }).waitFor();
  assert.equal(await inside.locator("nav").isVisible(), false);
  await tab.evaluate(() => document.querySelector("iframe").contentWindow.postMessage({ link: "show", at: 1 }, "*"));
  await inside.frameLocator("section:not(.off) iframe").getByRole("heading", { name: "VERSION two" }).waitFor();
  await until(() => tab.evaluate(() => heard.some(({ link, states }) => link === "live" && states.every((state) => state === "ready"))));
  await call("tools/call", { name: "stop_versions", arguments: {} });
  assert.match(await (await fetch(`${origin}/live/${review.id}/0`)).text(), /"names":\["Home","List"\]/);
  assert.deepEqual(await tab.evaluate(() => heard.filter(({ link }) => link === "shown")), [{ link: "shown", at: 0 }], "a switch that Link asked for is not reported back");
  const heading = inside.frameLocator("section:not(.off) iframe").getByRole("heading", { name: /VERSION two/ });
  const check = () => tab.evaluate(() => { heard.length = 0; document.querySelector("iframe").contentWindow.postMessage({ link: "check" }, "*"); });
  await heading.evaluate((node) => { node.textContent += " used"; });
  await check();
  await sleep(1000);
  assert.equal(await heading.textContent(), "VERSION two used");
  await stopApps();
  await until(() => rows().length === 0);
  await check();
  await until(() => tab.evaluate(() => heard.at(-1)?.states?.every((state) => state === "ready")));
  assert.equal(await heading.textContent(), "VERSION two");
  await submit({ title: "Done", not_live: "Pictures only", shots: [{ after: shot }] });
  await until(async () => (await (await fetch(`${origin}/live/${review.id}/0`)).text()).includes("already answered"));
});

test("the phone gets the same version through the Mac, without a check on the phone itself", async () => {
  const { connect, show, card, stopApps, rows, folder } = await setup();
  const call = connect();
  await show(call);
  const phone = await frame(await card(call), { engine: webkit, phone: true });
  await phone.enlarge("B");
  await phone.press();
  await heading(await phone.opened(), "VERSION two");
  writeFileSync(join(folder, "slow"), "");
  await stopApps();
  await until(() => rows().length === 0);
  await phone.press();
  await heading(await phone.opened(2), "VERSION two");
  assert.deepEqual(await phone.sent("ui/message"), []);
  writeFileSync(join(folder, "broken"), "");
  await stopApps();
  await until(() => rows().length === 0);
  await phone.press();
  const failed = await phone.opened(3);
  await failed.getByText("The app of this version stopped while it was starting.").waitFor();
  await phone.inside.getByRole("button", { name: "Pick B" }).click();
  assert.match((await phone.sent("ui/message"))[0].text, /^Picked version B, “two”/);
});

test("a version that cannot open says why, opens nothing, and can still be picked", async () => {
  const { connect, show, card, stopApps, stopHelper, rows, folder } = await setup();
  const call = connect();
  await show(call);
  const mac = await frame(await card(call));
  await mac.enlarge("A");
  const fails = async (why) => {
    await mac.press();
    await until(async () => (await mac.status()) === why);
  };
  writeFileSync(join(folder, "broken"), "");
  await stopApps();
  await until(() => rows().length === 0);
  await fails("The app of this version stopped while it was starting.");
  renameSync(folder, `${folder}-gone`);
  await fails("The files of this version were deleted.");
  await stopHelper();
  await fails("The app cannot open: the helper on this Mac is not running.");
  assert.deepEqual(await mac.sent("ui/open-link"), []);
  await mac.inside.getByRole("button", { name: "Pick A" }).click();
  await until(async () => (await mac.status()) === "Picked A, one");
});

test("a page with an error is not opened as the version", async () => {
  const { connect, show, card, folder, origin } = await setup();
  const call = connect();
  const { structuredContent } = await show(call);
  writeFileSync(join(folder, "error"), "");
  const mac = await frame(await card(call));
  await mac.enlarge("A");
  await mac.press();
  const tab = await mac.opened();
  await tab.locator("section:not(.off)").getByText("The app runs, but the page of this version gives error 500.").waitFor({ timeout: 20_000 });
  assert.ok(tab.url().startsWith(`${origin}/live/${structuredContent.reviewId}/`));
});

test("an answer stops the app and forgets its command, from the card and from the agent", async () => {
  const { connect, show, card, rows, env } = await setup();
  const call = connect();
  const { structuredContent } = await show(call);
  const record = () => JSON.parse(readFileSync(join(env.LINK_LIVE, `${structuredContent.reviewId}.json`), "utf8"));
  const [{ port }] = rows();
  const mac = await frame(await card(call));
  await mac.inside.getByRole("button", { name: "Pick A" }).click();
  await until(async () => rows().length === 0 && !(await accepts(port)));
  assert.deepEqual([record().closed, record().apps], [true, undefined]);

  await show(call, { title: "Again?" });
  const [again] = rows();
  await connect("other")("tools/call", { name: "stop_versions", arguments: {} });
  assert.ok(await accepts(again.port));
  call.end();
  const { result } = await connect("builder")("tools/call", { name: "stop_versions", arguments: {} });
  assert.match(result.content[0].text, /stopped/);
  await until(async () => rows().length === 0 && !(await accepts(again.port)));
});

test("an app ends by itself, also when the helper restarted, but not while someone uses it", async () => {
  const { connect, show, rows, stopHelper, helper } = await setup({ LINK_LIVE_KEEP: "3", LINK_LIVE_KEEP_IN_USE: "14", LINK_LIVE_SWEEP: "0.5" });
  const call = connect();
  await show(call);
  const [{ port }] = rows();
  const socket = request({ port, host: "127.0.0.1", path: "/", headers: { connection: "upgrade", upgrade: "x" } }).on("error", () => {});
  socket.write("");
  await stopHelper();
  await helper();
  await sleep(5000);
  assert.ok(await accepts(port));
  await until(async () => rows().length === 0 && !(await accepts(port)), 15_000);
  socket.destroy();
});

test("a worker that outlives its parent while the helper is down is stopped", async () => {
  const { connect, show, start, rows, helper, stopHelper } = await setup();
  await show(connect(), { start: { ...start, command: "node app.mjs --port $PORT & wait" } });
  const [{ pid, port }] = rows();
  await stopHelper();
  process.kill(pid, "SIGKILL");
  assert.ok(await accepts(port));
  await helper();
  await until(async () => rows().length === 0 && !(await accepts(port)));
});

test("a worker that starts later and leaves its parent is stopped with the app", async () => {
  const { connect, show, folder, rows, helper, stopHelper } = await setup();
  const late = await freePort();
  writeFileSync(join(folder, "app.mjs"), `import { createServer } from "node:http"; import { spawn } from "node:child_process";
let worker;
createServer((request, response) => {
  if (request.url === "/work") worker ??= spawn(process.execPath, ["-e", "require('http').createServer((q, r) => r.end()).listen(${late}, '127.0.0.1')"], { detached: true, stdio: "ignore" }) && spawn("/bin/sleep", ["${late}"], { stdio: "ignore" });
  response.end("ok");
}).listen(process.env.PORT, "127.0.0.1");`);
  await show(connect());
  const [{ pid, port }] = rows();
  const [{ mark }] = rows();
  const stranger = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)", "", `LINK_VERSION_RUN=${mark}`], { env: {}, detached: true, stdio: "ignore" });
  cleanups.push(() => stranger.kill("SIGKILL"));
  await stopHelper();
  await fetch(`http://127.0.0.1:${port}/work`);
  await until(() => accepts(late));
  process.kill(pid, "SIGKILL");
  await helper();
  await until(async () => rows().length === 0 && !(await accepts(late)));
  const lines = () => execFileSync("/bin/ps", ["-axo", "command="], { encoding: "utf8" }).split("\n");
  await until(() => !lines().includes(`/bin/sleep ${late}`));
  assert.equal(stranger.exitCode ?? stranger.signalCode, null);
});

test("a reused process ID or a run without its mark stops no other program", async () => {
  const { connect, show, rows, env, stopHelper, stopApps, helper } = await setup();
  await show(connect());
  await stopHelper();
  await stopApps();
  const stranger = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { detached: true, stdio: "ignore" });
  cleanups.push(() => stranger.kill("SIGKILL"));
  const [run] = rows();
  const born = "Mon Jan 5 10:00:00 2026";
  const reused = { ...run, pid: stranger.pid, born, exited: true, members: [{ pid: stranger.pid, born }] };
  writeFileSync(join(env.LINK_LIVE, "runs.json"), JSON.stringify({ runs: [reused, { ...reused, key: run.key.replace(/.$/, "7"), mark: undefined }], ports: [] }));
  await helper();
  await until(() => rows().length === 0);
  assert.equal(stranger.signalCode, null);
  assert.equal(stranger.exitCode, null);
});

test("a helper that ends in the middle of its work loses no app and finishes a closed card", async () => {
  const { connect, show, start, version, rows, env, stopHelper, helper } = await setup();
  const own = (name) => ({ ...version(name), start: { ...start, command: `${start.command} --name ${name}` } });
  const id = (await show(connect(), { versions: [own("one"), own("two")] })).structuredContent.reviewId;
  const [first, second] = rows();
  await stopHelper();
  process.kill(-first.pid, "SIGKILL");
  const cut = await helper();
  cut.kill("SIGKILL");
  await until(() => cut.signalCode !== null);
  assert.ok(rows().some(({ key }) => key === second.key));
  const file = join(env.LINK_LIVE, `${id}.json`);
  writeFileSync(file, JSON.stringify({ id, thread: "builder", closed: true }));
  await helper();
  await until(async () => rows().length === 0 && !(await accepts(second.port)));
  await until(() => readdirSync(env.LINK_LIVE).every((name) => !name.endsWith(".log")));
});

test("a page that always needs four seconds opens from the waiting page", async () => {
  const { connect, show, card, folder } = await setup();
  writeFileSync(join(folder, "app.mjs"), `import { createServer } from "node:http"; createServer((_, response) => setTimeout(() => response.setHeader("content-type", "text/html").end("<h1>VERSION slow</h1>"), 3500)).listen(process.env.PORT, "127.0.0.1");`);
  const call = connect();
  await show(call);
  const mac = await frame(await card(call));
  await mac.enlarge("A");
  await mac.press();
  await heading(await mac.opened(), "VERSION slow");
});

test("an answer that is still on its way stops an earlier press from opening", async () => {
  const { connect, show, card, folder, stopApps, rows } = await setup();
  const call = connect();
  await show(call);
  const mac = await frame(await card(call), { answerDelay: 4000 });
  writeFileSync(join(folder, "slow"), "");
  await stopApps();
  await until(() => rows().length === 0);
  await mac.enlarge("A");
  await mac.press();
  await mac.inside.getByRole("button", { name: "Pick A" }).click();
  await sleep(3500);
  assert.deepEqual(await mac.sent("ui/open-link"), []);
  await until(async () => (await mac.status()) === "Picked A, one");
  await until(() => rows().length === 0);
});

test("a version that hangs does not stop another one that uses the same app", async () => {
  const { connect, show, folder, rows, origin } = await setup({ LINK_LIVE_START: "8" });
  writeFileSync(join(folder, "app.mjs"), `import { createServer } from "node:http"; import { existsSync } from "node:fs"; createServer(({ url }, response) => existsSync("hang") && url.includes("one") ? 0 : setTimeout(() => response.end("ok"), existsSync("hang") ? 6200 : 0)).listen(process.env.PORT, "127.0.0.1");`);
  const id = (await show(connect())).structuredContent.reviewId;
  const [{ pid }] = rows();
  writeFileSync(join(folder, "hang"), "");
  const state = async (number, action = "state", method = "GET") => (await fetch(`${origin}/${action}/${id}/${number}`, { method })).json();
  await state(0, "start", "POST");
  await state(1, "start", "POST");
  await until(async () => (await state(1)).state === "ready");
  await until(async () => (await state(0)).why === "The app of this version does not answer.");
  assert.equal(rows()[0].pid, pid);
  assert.equal((await state(1)).state, "ready");
});

test("a page that waited does not get another app that took the port meanwhile", async () => {
  const { connect, show, rows, origin, stopApps } = await setup({ LINK_LIVE_SWEEP: "600" });
  const id = (await show(connect())).structuredContent.reviewId;
  const [{ port }] = rows();
  await stopApps();
  const thief = createServer((_, response) => response.end("OTHER")).listen(port, "127.0.0.1");
  await once(thief, "listening");
  cleanups.push(() => (thief.closeAllConnections(), thief.close()));
  const ask = async (path, method) => (await fetch(`${origin}/${path}`, { method })).json();
  await until(async () => (await ask(`start/${id}/1`, "POST")).state === "ready");
  const runsNow = rows().map(({ pid }) => pid);
  const now = await ask(`state/${id}/0`, "GET");
  assert.deepEqual([now.state, now.url], ["failed", undefined]);
  assert.deepEqual(rows().map(({ pid }) => pid), runsNow);
  const again = await ask(`start/${id}/0`, "POST");
  assert.equal(again.state, "ready");
  assert.notEqual(new URL(again.url).port, String(port));
});

test("closing a card does not wait for an app that is still starting", async () => {
  const { connect, show, folder, rows, stopApps, origin, env } = await setup();
  const id = (await show(connect())).structuredContent.reviewId;
  await stopApps();
  await until(() => rows().length === 0);
  writeFileSync(join(folder, "app.mjs"), "setInterval(() => {}, 1000);");
  for (const delay of [0, 20, 60, 1500]) {
    writeFileSync(join(env.LINK_LIVE, `${id}.json`), JSON.stringify({ ...JSON.parse(readFileSync(join(env.LINK_LIVE, `${id}.json`), "utf8")), closed: undefined, versions: [{ name: "one", app: 0, url: "http://127.0.0.1:1/" }], apps: [{ folder, command: "node app.mjs $PORT", path: process.env.PATH }] }));
    const pressed = fetch(`${origin}/start/${id}/0`, { method: "POST" });
    await sleep(delay);
    const begun = Date.now();
    await fetch(`${origin}/close/${id}`, { method: "POST" });
    assert.ok(Date.now() - begun < 5000);
    assert.equal(rows().length, 0);
    await pressed;
    await until(() => !execFileSync("/usr/sbin/lsof", ["-a", "-u", process.env.USER, "-c", "node", "-d", "cwd", "-Fn"], { encoding: "utf8" }).split("\n").includes(`n${folder}`));
  }
});

test("saved runs that cannot be read are not replaced by none", async () => {
  const { connect, show, rows, env, stopHelper, helper, health } = await setup();
  await show(connect());
  const [{ port }] = rows();
  await stopHelper();
  const file = join(env.LINK_LIVE, "runs.json");
  chmodSync(file, 0);
  const child = spawn(process.execPath, [join(here, "live.mjs"), "serve"], { env, stdio: "ignore" });
  await once(child, "exit");
  assert.equal(await health(), undefined);
  chmodSync(file, 0o600);
  assert.equal(rows()[0].port, port);
  await helper();
});

test("a version without a page says so", async () => {
  const { connect, show, folder } = await setup();
  writeFileSync(join(folder, "app.mjs"), `import { createServer } from "node:http"; createServer((_, response) => response.writeHead(204).end()).listen(process.env.PORT, "127.0.0.1");`);
  assert.match((await show(connect())).content[0].text, /gives error 204/);
});

test("a page that waits starts nothing, so an app that keeps stopping runs once for each press", async () => {
  const { connect, show, folder, stopApps, rows, origin } = await setup();
  const id = (await show(connect())).structuredContent.reviewId;
  await stopApps();
  await until(() => rows().length === 0);
  writeFileSync(join(folder, "app.mjs"), `import { createServer } from "node:http"; import { appendFileSync } from "node:fs"; appendFileSync("starts", "x"); createServer((_, response) => { response.end("ok"); setTimeout(() => process.exit(), 100); }).listen(process.env.PORT, "127.0.0.1");`);
  await fetch(`${origin}/start/${id}/0`, { method: "POST" });
  const begun = readFileSync(join(folder, "starts"), "utf8");
  for (let polls = 0; polls < 10; polls++) {
    await sleep(300);
    await fetch(`${origin}/state/${id}/0`);
  }
  assert.equal(readFileSync(join(folder, "starts"), "utf8"), begun);
});

test("one card that cannot be read does not keep another one open", async () => {
  const { connect, show, rows, env, origin } = await setup();
  const first = (await show(connect("first"))).structuredContent.reviewId;
  const second = (await show(connect("second"))).structuredContent.reviewId;
  chmodSync(join(env.LINK_LIVE, `${first}.json`), 0);
  await fetch(`${origin}/close/${second}`, { method: "POST" });
  assert.deepEqual(rows().map(({ key }) => key.slice(0, 36)), [first]);
  chmodSync(join(env.LINK_LIVE, `${first}.json`), 0o600);
});

test("a page that leads to another app is not the version", async () => {
  const { connect, show, folder } = await setup();
  const other = createServer((_, response) => response.end("OTHER")).listen(0, "127.0.0.1");
  await once(other, "listening");
  cleanups.push(() => (other.closeAllConnections(), other.close()));
  writeFileSync(join(folder, "app.mjs"), `import { createServer } from "node:http"; createServer((_, response) => response.writeHead(302, { location: "http://127.0.0.1:${other.address().port}/" }).end()).listen(process.env.PORT, "127.0.0.1");`);
  assert.match((await show(connect())).content[0].text, /leads to another app/);
  const back = createServer((_, response) => response.writeHead(302, { location: `http://127.0.0.1:${home}/done` }).end()).listen(0, "127.0.0.1");
  let home;
  await once(back, "listening");
  cleanups.push(() => (back.closeAllConnections(), back.close()));
  back.prependListener("request", ({ url }) => (home = url.slice(1)));
  writeFileSync(join(folder, "app.mjs"), `import { createServer } from "node:http"; createServer(({ url }, response) => (url === "/done" ? response.end("BACK") : response.writeHead(302, { location: "http://127.0.0.1:${back.address().port}/" + process.env.PORT }).end())).listen(process.env.PORT, "127.0.0.1");`);
  assert.match((await show(connect())).content[0].text, /leads to another app/);
});

test("only the last press opens, and none after an answer", async () => {
  const { connect, show, card, start, version, stopApps, rows, folder } = await setup();
  const own = (name, extra) => ({ ...version(name), start: { ...start, command: `${extra}${start.command} --name ${name}` } });
  const call = connect();
  await show(call, { versions: [own("one", "[ ! -e slow-one ] || sleep 3; "), own("two", "")] });
  const mac = await frame(await card(call));
  writeFileSync(join(folder, "slow-one"), "");
  await stopApps();
  await until(() => rows().length === 0);
  await mac.enlarge("A");
  await mac.press();
  await mac.enlarge("B");
  await mac.press();
  await heading(await mac.opened(), "VERSION two");
  await sleep(4000);
  assert.equal((await mac.sent("ui/open-link")).length, 1);
  await stopApps();
  await until(() => rows().length === 0);
  await mac.enlarge("A");
  await mac.press();
  await mac.inside.getByRole("button", { name: "Pick A" }).click();
  await sleep(4000);
  assert.equal((await mac.sent("ui/open-link")).length, 1);
  await until(() => rows().length === 0);
});

test("only the card can start an app: no other site, address or command", async () => {
  const { connect, show, origin, rows, stopApps } = await setup();
  const { structuredContent } = await show(connect());
  await stopApps();
  await until(() => rows().length === 0);
  const id = structuredContent.reviewId;
  const send = (path, options) => new Promise((resolve, reject) => {
    request(`${origin}${path}`, options, (response) => response.resume().on("end", () => resolve(response))).on("error", reject).end();
  });
  assert.equal((await send(`/start/${id}/0`, { method: "POST", headers: { host: "evil.example" } })).statusCode, 403);
  assert.equal((await send(`/start/${id}/0`, { method: "GET" })).statusCode, 404);
  assert.equal((await send("/start/..%2f..%2fsecret/0", { method: "POST" })).statusCode, 404);
  assert.equal((await send("/health", { headers: { origin: "https://evil.example" } })).headers["access-control-allow-origin"], undefined);
  assert.equal(rows().length, 0);
});

test("install and rollback leave nothing behind", async () => {
  const { env, health, connect, show, rows } = await setup();
  const base = join(env.LINK_LIVE, "..");
  const agents = join(base, "agents");
  mkdirSync(agents);
  const fake = join(base, "launchctl");
  writeFileSync(fake, `#!${process.execPath}
import { execFile, execFileSync, spawn } from "node:child_process";
if (process.argv[2] === "bootstrap") {
  const plist = JSON.parse(execFileSync("/usr/bin/plutil", ["-convert", "json", "-o", "-", process.argv[4]]));
  spawn(plist.ProgramArguments[0], plist.ProgramArguments.slice(1), { env: { HOME: process.env.HOME, ...plist.EnvironmentVariables }, detached: true, stdio: "ignore" }).unref();
}
`, { mode: 0o755 });
  const live = (command) => execFileSync(process.execPath, [join(here, "live.mjs"), command], { env: { ...env, LINK_LIVE_AGENTS: agents, LINK_LIVE_LAUNCHCTL: fake, PATH: env.PATH + delimiter }, stdio: "pipe" });
  live("install");
  const first = await health();
  live("install");
  assert.notEqual((await health()).pid, first.pid);
  assert.deepEqual(readdirSync(agents), ["com.link-stack.live.plist"]);
  const result = await show(connect());
  assert.notEqual(result.isError, true, result.content[0].text);
  const [{ port }] = rows();
  assert.throws(() => execFileSync(process.execPath, [join(here, "live.mjs"), "uninstall"], { env: { ...env, LINK_LIVE: join(base, "elsewhere"), LINK_LIVE_AGENTS: agents, LINK_LIVE_LAUNCHCTL: fake }, stdio: "pipe" }), /Another program/);
  assert.ok(await health());
  const running = (await health()).pid;
  const bystander = spawn(process.execPath, ["-e", `require("net").createServer().listen(${env.LINK_LIVE_PORT}, "::1", () => console.log("up"))`], { stdio: ["ignore", "pipe", "ignore"] });
  cleanups.push(() => bystander.kill());
  await once(bystander.stdout, "data");
  process.kill(running, "SIGKILL");
  await until(async () => !(await health()));
  const liar = createServer((_, response) => response.end(JSON.stringify({ name: "link-live", home: env.LINK_LIVE, pid: bystander.pid }))).listen(env.LINK_LIVE_PORT, "127.0.0.1");
  await once(liar, "listening");
  await assert.rejects(new Promise((resolve, reject) => {
    execFile(process.execPath, [join(here, "live.mjs"), "uninstall"], { env: { ...env, LINK_LIVE_AGENTS: agents, LINK_LIVE_LAUNCHCTL: fake } }, (error) => (error ? reject(error) : resolve()));
  }), /Another program/);
  assert.equal(bystander.exitCode ?? bystander.signalCode, null);
  liar.closeAllConnections();
  liar.close();
  bystander.kill();
  live("uninstall");
  assert.equal(await health(), undefined);
  assert.equal(await accepts(port), false);
  assert.deepEqual(readdirSync(agents), []);
});
});
