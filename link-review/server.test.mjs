import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const dir = mkdtempSync(join(tmpdir(), "link-review-test-"));
const checks = [{ label: "Opens", result: "passed" }];
const folder = join(dir, "project");
const picture = (name, color) => {
  const path = join(dir, name);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `color=${color}:s=400x300`, "-frames:v", "1", path]);
  return path;
};

function connect(t, thread = "builder") {
  const child = spawn(process.execPath, [fileURLToPath(new URL("./server.mjs", import.meta.url))], { stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, LINK_CHECKS: join(dir, "checks"), T3CODE_THREAD_ID: thread } });
  t.after(() => child.kill());
  const waiting = new Map();
  createInterface({ input: child.stdout }).on("line", (line) => {
    const message = JSON.parse(line);
    waiting.get(message.id)(message);
  });
  let id = 0;
  return (method, params) => new Promise((resolve) => {
    waiting.set(++id, resolve);
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
  });
}
const submit = (call, input) => call("tools/call", { name: "submit_for_review", arguments: { size: "small", used: "no UI", not_live: "Pictures only", ...input } });
const readCard = async (call) => {
  const { result } = await call("resources/read", { uri: "ui://link-review/card.html" });
  return JSON.parse(/id="review">(.*?)<\/script>/s.exec(result.contents[0].text)[1]);
};

test("the card page carries the submitted pictures and matches the tool result", async (t) => {
  const call = connect(t);
  const { result: list } = await call("tools/list");
  assert.equal(list.tools.find(({ name }) => name === "submit_for_review")._meta.ui.resourceUri, "ui://link-review/card.html");
  const { result } = await submit(call, {
    title: "Green </script> heading",
    shots: [{ before: picture("a.png", "red"), after: picture("b.png", "green") }],
    checks,
  });
  const review = await readCard(call);
  assert.equal(review.id, result.structuredContent.reviewId);
  assert.equal(review.title, "Green </script> heading");
  assert.ok(review.shots[0].before.data.length > 0 && review.shots[0].after.data.length > 0);
});

test("a bad path is an error the agent can fix, and keeps the last card", async (t) => {
  const call = connect(t);
  const first = await submit(call, { title: "First", checks });
  for (const after of ["relative.png", join(dir, "missing.png"), "/etc/hosts"]) {
    const { result } = await submit(call, { title: "Second", shots: [{ after }], checks });
    assert.equal(result.isError, true);
  }
  assert.equal((await readCard(call)).id, first.result.structuredContent.reviewId);
});

test("a large recording is made small enough for the page", async (t) => {
  const call = connect(t);
  const recording = join(dir, "big.mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=1600x1000:d=8", "-c:v", "libx264", "-b:v", "12M", "-minrate", "12M", "-maxrate", "12M", "-bufsize", "12M", recording]);
  const { result } = await submit(call, { title: "Replay", recording, checks });
  assert.notEqual(result.isError, true);
  const { result: page } = await call("resources/read", { uri: "ui://link-review/card.html" });
  assert.ok(Buffer.byteLength(page.contents[0].text) < 5 * 1024 * 1024);
});

test("a tester counts only as another agent, once, and shows when the files changed since", async (t) => {
  mkdirSync(folder);
  const git = (...args) => execFileSync("git", ["-C", folder, "-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { encoding: "utf8" });
  git("init", "-q");
  writeFileSync(join(folder, "a.txt"), "one");
  git("add", "-A");
  git("commit", "-qm", "one");
  writeFileSync(join(folder, "a.txt"), "two");
  writeFileSync(join(folder, "new.txt"), "new");
  const before = git("status", "--porcelain");

  // Each agent has its own copy of the server.
  const [checker, builder] = [connect(t, "checker"), connect(t, "builder")];
  const report = { role: "Breaker", folder, summary: "It works.", findings: [{ problem: "Slow.", severity: "minor" }], checks };
  const { result: { structuredContent: { checkId } } } = await checker("tools/call", { name: "report_second_check", arguments: report });
  assert.equal(git("status", "--porcelain"), before);
  const send = (call, input) => call("tools/call", { name: "submit_for_review", arguments: { title: "Done", size: "small", used: "no UI", checks, ...input } });

  await send(builder, {});
  assert.deepEqual((await readCard(builder)).testers, []);
  assert.equal((await send(checker, { testers: [{ checkId }] })).result.isError, true);
  assert.equal((await send(connect(t, ""), { testers: [{ checkId }] })).result.isError, true);
  assert.equal((await send(builder, { testers: [{ checkId: "../../secret" }] })).result.isError, true);

  git("add", "-A");
  git("commit", "-qm", "two");
  await send(builder, { testers: [{ checkId }] });
  assert.deepEqual((await readCard(builder)).testers, [{ role: "Breaker", summary: report.summary, findings: report.findings, checks, files: "same" }]);
  assert.equal((await send(builder, { testers: [{ checkId }, { checkId }] })).result.isError, true);
  await send(builder, { testers: [{ checkId, fixed: [1] }] });
  assert.equal((await readCard(builder)).testers[0].findings[0].fixed, true);
  assert.match((await send(builder, { testers: [{ checkId, fixed: [2] }] })).result.content[0].text, /no finding 2/);
  const { result: serious } = await checker("tools/call", { name: "report_second_check", arguments: { ...report, findings: [{ problem: "Broken.", severity: "must_fix" }] } });
  await send(builder, { testers: [{ checkId: serious.structuredContent.checkId, fixed: [1] }] });
  assert.deepEqual((await readCard(builder)).testers[0].findings, [{ problem: "Broken.", severity: "must_fix", fixed: true }]);
  writeFileSync(join(folder, "new.txt"), "changed");
  await send(builder, { testers: [{ checkId }] });
  assert.equal((await readCard(builder)).testers[0].files, "changed");
});

test("a decision carries every option with its diagram, and refuses half a comparison", async (t) => {
  const call = connect(t);
  const diagram = '<svg viewBox="0 0 440 120"><rect class="box" x="4" y="4" width="90" height="40"/></svg>';
  const option = (name, more = { diagram }) => ({ name, gives: "Fast.", costs: "A copy.", ...more });
  const ask = (options, more) => call("tools/call", { name: "ask_decision", arguments: { title: "Which?", context: "Slow today.", options, ...more } });
  const { result } = await ask([option("One"), option("Two")], { recommended: { name: "Two", why: "Simple." } });
  const card = await readCard(call);
  assert.equal(card.id, result.structuredContent.reviewId);
  assert.deepEqual(card.options.map(({ name, diagram }) => [name, diagram]), [["One", diagram], ["Two", diagram]]);
  assert.notEqual((await ask([option("One", {}), option("Two", {})])).result.isError, true);
  assert.notEqual((await ask([option("One", { picture: picture("o1.png", "red") }), option("Two", { picture: picture("o2.png", "blue") })])).result.isError, true);
  for (const bad of [[option("One")], [option("One"), option("One")], [option("One"), option("Two", {})], [option("One"), option("Two", { diagram: "<p>no</p>" })]]) {
    assert.equal((await ask(bad)).result.isError, true);
  }
});

test("a detailed decision needs steps that match its diagram, and one value per option", async (t) => {
  const call = connect(t);
  const draw = (label, numbers = [1, 2]) => `<svg viewBox="0 0 560 250"><rect class="box" x="4" y="4" width="90" height="40"/><text x="49" y="28">${label}</text>${numbers.map((n) => `<text class="step" x="${100 + n * 40}" y="100">${n}</text>`).join("")}</svg>`;
  const option = (name, diagram = draw("App")) => ({ name, gives: "Fast.", costs: "A copy.", diagram, steps: ["It saves.", "It sends."] });
  const compare = [{ point: "Delay", values: ["None", "5 s"] }, { point: "Work", values: ["None", "Small"] }];
  const ask = async (options, points = compare) => (await call("tools/call", { name: "ask_decision", arguments: { title: "Where?", context: "Lost today.", options, compare: points } })).result;
  assert.notEqual((await ask([option("One"), option("Two")])).isError, true);
  const card = await readCard(call);
  assert.deepEqual([card.compare, card.options[1].steps], [compare, ["It saves.", "It sends."]]);
  const refused = async (words, ...input) => assert.match((await ask(...input)).content[0].text, words);
  await refused(/match its 2 steps/, [option("One"), option("Two", draw("App", [1]))]);
  await refused(/wider than its box/, [option("One"), option("Two", draw("Long part name"))]);
  await refused(/on top of/, [option("One"), option("Two", draw("App").replace("</svg>", '<text x="52" y="30">Page</text></svg>'))]);
  await refused(/outside the picture/, [option("One"), option("Two", draw("App").replace("</svg>", '<text x="558" y="200">Page</text></svg>'))]);
  await refused(/diagram and steps/, [option("One"), { ...option("Two"), steps: undefined }]);
  await refused(/one value per option/, [option("One"), option("Two")], [{ point: "Delay", values: ["None"] }]);
});

test("a card must say what its design is based on", async (t) => {
  const call = connect(t);
  for (const used of [undefined, " "]) assert.match((await submit(call, { title: "A", used, checks })).result.content[0].text, /"used"/);
  await submit(call, { title: "A", used: "ui-craft: row spacing", checks });
  assert.equal((await readCard(call)).used, "ui-craft: row spacing");
});

test("only a small change gets a card without another agent's report", async (t) => {
  mkdirSync(folder, { recursive: true });
  const builder = connect(t);
  const report = async (name, role, method, value = "passed") => {
    const { result } = await connect(t, name)("tools/call", { name: "report_second_check", arguments: { role, method, folder, summary: "Done.", findings: [], checks: [{ label: "Tried it", result: value }] } });
    return { checkId: result.structuredContent.checkId };
  };
  const [happy, breaker, review, blocked, own] = await Promise.all([report("a", "Preview tester", "used_app"), report("b", "Breaker", "used_app"), report("c", "Code audit", "read_code"), report("d", "Tester", "used_app", "not_tested"), report("builder", "Tester", "used_app")]);
  const refused = async (words, input, call = builder) => {
    const { result } = await submit(call, { title: "Export", checks, ...input });
    assert.equal(result.isError, true);
    assert.match(result.content[0].text, words);
  };
  const shown = async (input, call = builder) => {
    const { result } = await submit(call, { title: "Export", checks, ...input });
    assert.notEqual(result?.isError, true, result?.content[0].text);
    return readCard(call);
  };
  await refused(/"size"/, { size: undefined });
  await refused(/"size"/, { size: "tiny" });
  await refused(/this has 0.*TEST\.md/, { size: "normal", testers: null });
  await refused(/this has 0/, { size: "normal", testers: [review] });
  await refused(/this has 1/, { size: "risky", testers: [happy, review] });
  await refused(/delegate_task/, { size: "normal", testers: [own] });
  const small = await shown({ size: "small", testers: [review] });
  assert.deepEqual([small.size, small.tested], ["small", false]);
  assert.equal((await shown({ title: "Broken app", size: "normal", testers: [blocked] })).tested, false);
  await shown({ size: "risky", testers: [happy, breaker] });
  await shown({ size: "risky", testers: [happy, breaker, review] });
  assert.equal((await shown({ size: "normal", testers: [happy] })).tested, true);
  for (const call of [builder, connect(t), connect(t, "other builder")]) await refused(/tested other work: “Export”/, { title: "Import", size: "normal", testers: [happy] }, call);
  await shown({ title: "Export v2", replaces: "Export", size: "small" });
  await shown({ title: "Export v3", replaces: "Export v2", size: "normal", testers: [happy] });
  assert.equal((await shown({ size: "normal" }, connect(t, ""))).tested, false);
});

test("unknown methods get an error", async (t) => {
  const call = connect(t);
  assert.equal((await call("nope")).error.code, -32601);
  assert.ok((await call("tools/call", { name: "toString" })).error);
});

test("the card carries the saved check, and asks once for a new run after an edit", async (t) => {
  const app = join(dir, "saved");
  mkdirSync(join(app, ".agents/skills/verify-hello"), { recursive: true });
  execFileSync("git", ["init", "-q", app]);
  const page = '<!doctype html><meta name=viewport content="width=device-width"><h1>Hello</h1><a href="?done">Go</a><p></p><script>if(location.search)document.querySelector("p").textContent="Done"</script>';
  writeFileSync(join(app, "index.html"), page);
  writeFileSync(join(app, ".agents/skills/verify-hello/SKILL.md"), '```link-browser\n{"path":"/","steps":[{"see":"Hello"},{"click":"Go"},{"see":"Done"},{"reload":true},{"see":"Done"},{"back":true},{"see":"Hello"}]}\n```\n');
  const server = createServer((_, response) => response.setHeader("content-type", "text/html").end(page)).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => (server.closeAllConnections(), server.close()));
  const call = connect(t);
  const check = () => call("tools/call", { name: "run_saved_check", arguments: { folder: app, url: `http://127.0.0.1:${server.address().port}` } });

  assert.match((await check()).result.content[0].text, /^verify-hello passed: 7 steps/);
  assert.equal((await submit(call, { title: "A", checks })).result.isError, undefined);
  const { saved } = await readCard(call);
  assert.deepEqual([saved.steps, saved.failure, saved.files, saved.folder], [7, undefined, "same", undefined]);

  writeFileSync(join(app, "index.html"), `${page} edited`);
  assert.match((await submit(call, { title: "B", checks })).result.content[0].text, /run_saved_check again/);
  assert.equal((await submit(call, { title: "B", checks })).result.isError, undefined);
  assert.equal((await readCard(call)).saved.files, "changed");
});
