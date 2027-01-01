import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readBlock, runSavedCheck } from "./saved-check.mjs";

const PAGE = `<!doctype html><meta name=viewport content="width=device-width"><h1>Orders</h1>
<label>Search <input id=q placeholder="Search supplier"></label><button id=c>Clear</button>
<p id=n>2 orders</p><a href="?order=7">Order 7</a><p id=o></p><div style="overflow:auto;max-width:300px"><table style="width:900px"><tr><td>Acme</td><td>Total $40</td></tr></table></div>
<script>q.oninput=()=>{n.textContent=q.value?"1 order":"2 orders";localStorage.q=q.value};q.value=localStorage.q??"";q.oninput();c.onclick=()=>{q.value="";q.oninput()};if(location.search.includes("order"))o.textContent="Ships on Friday"</script>`;
const PLACE = [{ click: "Order 7" }, { see: "Ships on Friday" }, { reload: true }, { see: "Ships on Friday" }, { back: true }, { see: "Orders" }];
const STEPS = [
  { see: "Orders" },
  { see: "Total $40" },
  { fill: "Search supplier", value: "Acme" },
  { see: "1 order" },
  { hidden: "2 orders" },
  { reload: true },
  { see: "1 order" },
  { keyboard: "Clear", value: "Enter" },
  { see: "2 orders" },
  { input: "Search supplier", value: "" },
  ...PLACE,
  { hidden: "Ships on Friday" },
];
const block = (steps, more = {}) => `---\nname: verify-orders\ndescription: x\n---\n\n\`\`\`link-browser\n${JSON.stringify({ path: "index.html", steps, ...more })}\n\`\`\`\n`;

async function app(t, page = PAGE, steps = STEPS) {
  const folder = mkdtempSync(join(tmpdir(), "saved-check-test-"));
  execFileSync("git", ["init", "-q", folder]);
  writeFileSync(join(folder, "index.html"), page);
  if (steps) {
    mkdirSync(join(folder, ".agents/skills/verify-orders"), { recursive: true });
    writeFileSync(join(folder, ".agents/skills/verify-orders/SKILL.md"), block(steps));
  }
  const server = createServer((_, response) => response.setHeader("content-type", "text/html").end(readFileSync(join(folder, "index.html"))));
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  t.after(() => (server.closeAllConnections(), server.close()));
  return { folder, url: `http://127.0.0.1:${server.address().port}/other?x=1` };
}

test("a working app passes in both browsers, wide and narrow", async (t) => {
  const result = await runSavedCheck(await app(t));
  assert.equal(result.failure, undefined);
  assert.deepEqual(result.ran, ["Chromium, wide", "Chromium, narrow", "WebKit, wide", "WebKit, narrow"]);
  assert.equal(result.steps, 17);
});

test("a broken app fails at the step that shows it", async (t) => {
  const broken = {
    "a control that does nothing": [PAGE.replace("c.onclick", "c.onx"), /see “2 orders”/, /not found/],
    "a value lost on reload": [PAGE.replace("localStorage.q=q.value", "0"), /see “1 order”/, /not found/],
    "a script error": [PAGE.replace('q.value="";', "nope();"), /keyboard “Clear”|see “2 orders”/, /page had an error: .*nope/],
    "a page wider than the narrow screen": [PAGE + "<div style='width:700px'>wide</div>", /see “Orders”/, /wider than the screen/],
    "a panel that scrolls sideways": [PAGE + "<main style='overflow-y:auto;width:300px'><p style='width:500px'>Too wide</p></main>", /see “Orders”/, /“Too wide” is too wide for its panel/],
    "an opened record lost on reload": [PAGE.replace('href="?order=7"', `href="#" onclick="o.textContent='Ships on Friday';history.pushState(0,'','?order=7')"`).replace('if(location.search.includes("order"))', "if(0)"), /see “Ships on Friday”/, /not found/],
    "an opened record without its own address": [PAGE.replace('href="?order=7"', `href="#" onclick="sessionStorage.o=1;o.textContent='Ships on Friday';return false"`).replace('location.search.includes("order")', "sessionStorage.o"), /back “in the browser”/, /left the app/],
    "a value cut off at the side": [PAGE.replace("overflow:auto", "overflow:hidden"), /Total \$40/, /cut off|wider/],
  };
  await Promise.all(Object.entries(broken).map(async ([name, [page, step, why]]) => {
    const { failure } = await runSavedCheck(await app(t, page));
    assert.match(failure?.step ?? "passed", step, name);
    assert.match(failure.why, why, name);
  }));
});

test("a cut-off copy on the page that is just leaving does not count", async (t) => {
  const leaving = PAGE + `<div id=old style="overflow:hidden;width:20px"><button style="width:200px">Send order</button></div><p id=sent></p>
<script>setTimeout(()=>{old.remove();const b=document.createElement("button");b.textContent="Send order";b.onclick=()=>{sent.textContent="Order sent"};document.body.append(b)},600)</script>`;
  const steps = [{ see: "Orders" }, { click: "Send order" }, { see: "Order sent" }, ...PLACE];
  assert.equal((await runSavedCheck(await app(t, leaving, steps))).failure, undefined);
});

test("an area named in sideways may scroll sideways", async (t) => {
  const project = await app(t, PAGE + "<main class=board style='overflow-x:auto;width:300px'><p style='width:500px'>Lanes</p></main>");
  writeFileSync(join(project.folder, ".agents/skills/verify-orders/SKILL.md"), block(STEPS, { sideways: ".board" }));
  assert.equal((await runSavedCheck(project)).failure, undefined);
});

test("a project without a check gets the format, and a bad check says what is wrong", async (t) => {
  await assert.rejects(runSavedCheck(await app(t, PAGE, null)), /no saved check yet[^]*link-browser/);
  assert.throws(() => readBlock(block([{ see: "Orders" }, { click: "Clear" }])), /end with see/);
  assert.throws(() => readBlock(block([{ see: "Orders" }, { press: "Clear" }, { see: "x" }])), /Step 2 has an unknown action: press/);
  const without = (drop) => block([{ see: "Orders" }, ...PLACE.filter((_, index) => index !== drop)]);
  assert.ok(readBlock(without()));
  for (const drop of PLACE.keys()) assert.throws(() => readBlock(without(drop)), /reload and Back keep the place|end with see/);
  assert.throws(() => readBlock(block([{ see: "Orders" }, ...PLACE.with(0, { ...PLACE[0], width: 1280 })])), /At 390 px/);
  assert.equal(readBlock("# Only words"), undefined);
});

test("only a localhost app can be checked", async (t) => {
  const { folder } = await app(t);
  await assert.rejects(runSavedCheck({ folder, url: "https://example.com" }), /not a localhost address/);
});
