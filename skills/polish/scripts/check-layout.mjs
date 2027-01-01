#!/usr/bin/env node
import { mkdirSync, mkdtempSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { state: { type: "string" }, out: { type: "string" } } });
const url = positionals[0];
if (!url) {
  console.error("Usage: check-layout.mjs <URL> [--state <file>] [--out <folder>]");
  process.exit(2);
}
const loadPlaywright = () => {
  for (const base of [join(process.cwd(), "package.json"), join(homedir(), ".link-stack/link-review/package.json")]) {
    for (const name of ["playwright-core", "playwright"]) {
      try {
        return createRequire(base)(name);
      } catch {}
    }
  }
  console.error("Needs playwright-core, in this project or in ~/.link-stack/link-review.");
  process.exit(2);
};
const { chromium } = loadPlaywright();
const out = values.out ? resolve(values.out) : mkdtempSync(join(tmpdir(), "check-layout-"));
mkdirSync(out, { recursive: true });

const measure = (touch) => {
  const SCALE = [0, 1, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96];
  const found = [];
  const note = (kind, detail, element) => {
    const name = element.id ? `#${element.id}` : [...element.classList].slice(0, 2).map((part) => `.${part}`).join("");
    const words = (element.getAttribute("aria-label") ?? element.innerText ?? "").trim().replace(/\s+/g, " ").slice(0, 28);
    found.push({ kind, detail, where: `${element.tagName.toLowerCase()}${name}${words ? ` “${words}”` : ""}` });
  };
  const visible = (element) => {
    const box = element.getBoundingClientRect();
    return box.width > 1 && box.height > 1 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const elements = [...document.body.querySelectorAll("*")].filter((element) => !element.closest("svg, [aria-hidden=true]") && visible(element));
  const onScale = (value) => SCALE.some((step) => Math.abs(step - Math.abs(value)) < 0.3);
  for (const element of elements) {
    const style = getComputedStyle(element);
    const px = (name) => Number.parseFloat(style[name]) || 0;
    const checked = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "marginTop", "marginBottom"];
    if (/flex|grid/.test(style.display)) checked.push("rowGap", "columnGap");
    const autoCentered = Math.abs(px("marginTop") - px("marginBottom")) < 0.3 && /flex|grid/.test(getComputedStyle(element.parentElement).display);
    for (const name of checked) {
      if (autoCentered && name.startsWith("margin")) continue;
      const pushedByAuto = name.startsWith("margin") && Math.abs(px(name)) > 96;
      if (!onScale(px(name)) && !pushedByAuto) note("Space is not on the scale", `${/^(padding|margin)|Gap$/.exec(name)[0].toLowerCase()} ${Math.round(px(name) * 10) / 10}`, element);
    }
    const ownText = [...element.childNodes].some((node) => node.nodeType === 3 && node.data.trim().length > 90);
    if (ownText) {
      const range = document.createRange();
      range.selectNodeContents(element);
      const lines = new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size;
      const perLine = element.innerText.length / Math.max(1, lines);
      if (perLine > 75) note("Text line is too long", `about ${Math.round(perLine)} characters`, element);
    }
    if (touch && element.matches("button, [role=button], select, textarea, input:not([type=checkbox], [type=radio], [type=range], [type=hidden])")) {
      const extra = ["::before", "::after"].map((part) => getComputedStyle(element, part)).filter((part) => part.content !== "none" && part.position === "absolute").map((part) => Number.parseFloat(part.height) || 0);
      const height = Math.max(element.getBoundingClientRect().height, ...extra);
      if (height < 43.5) note("Touch target is below 44", `${Math.round(height)} high`, element);
    }
    const children = [...element.children].filter((child) => visible(child) && !/absolute|fixed/.test(getComputedStyle(child).position) && !/^inline/.test(getComputedStyle(child).display));
    for (let index = 1; index < children.length; index++) {
      const [above, below] = [children[index - 1].getBoundingClientRect(), children[index].getBoundingClientRect()];
      const off = Math.abs(above.left - below.left);
      if (below.top >= above.bottom - 1 && off >= 0.8 && off < 4) note("Left edges almost line up", `${Math.round(off * 10) / 10} px off`, children[index]);
    }
  }
  if (innerWidth >= 1280) {
    const area = ({ width, height }) => width * height;
    const isSurface = (element) => {
      const { boxShadow, borderTopWidth, borderBottomWidth, borderTopLeftRadius } = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return Number.parseFloat(borderTopLeftRadius) > 0 && box.width >= 200 && box.height >= 72 && (boxShadow !== "none" || (Number.parseFloat(borderTopWidth) > 0 && Number.parseFloat(borderBottomWidth) > 0));
    };
    const surfaces = elements.filter((element) => !element.closest("nav, dialog, [role=dialog]") && isSurface(element));
    const cards = surfaces.filter((element) => !surfaces.some((other) => other !== element && other.contains(element))).map((element) => ({ element, box: element.getBoundingClientRect() }));
    const words = elements.filter((element) => [...element.childNodes].some((node) => node.nodeType === 3 && node.data.trim())).map((element) => element.getBoundingClientRect());
    const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 24;
    for (const { element, box } of cards) {
      const beside = cards.filter((other) => !overlaps(other.box, box) && other.box.top < box.bottom && other.box.bottom > box.bottom);
      if (beside.length === 0) continue;
      const below = [...cards.map((other) => other.box), ...words].filter((other) => area(other) > 0 && other.top >= box.bottom - 1 && overlaps(other, box)).map(({ top }) => top);
      const hole = Math.min(...below, Math.max(...beside.map((other) => other.box.bottom))) - box.bottom;
      if (hole > 24) note("Columns do not end together", `${Math.round(hole / 10) * 10} px empty under it`, element);
    }
    const menus = elements.filter((element) => element.matches("nav, [role=navigation]") && !element.querySelector("nav")).filter((element) => {
      const { width, height } = element.getBoundingClientRect();
      return width >= 120 && width <= 420 && height > width && height > innerHeight * 0.4;
    });
    for (const second of menus.slice(1)) {
      if (!overlaps(menus[0].getBoundingClientRect(), second.getBoundingClientRect())) note("Two side menus", "beside each other", second);
    }
    const isMarked = (row, rows) => {
      if ([row, ...row.querySelectorAll("*")].some((element) => element.matches("[aria-current]:not([aria-current=false]), [aria-selected=true], [aria-pressed=true]"))) return true;
      const color = (element) => getComputedStyle(element).backgroundColor;
      return rows.filter((other) => color(other) === color(row)).length === 1 && rows.filter((other) => color(other) === color(rows.find((first) => first !== row))).length === rows.length - 1;
    };
    const panes = elements.filter((element) => {
      const { width, height, bottom } = element.getBoundingClientRect();
      return width >= 280 && height >= innerHeight * 0.6 && bottom >= innerHeight * 0.85 && !element.closest("nav, [role=navigation]");
    });
    const isBesideList = (pane, list) => {
      if (pane.contains(list) || pane.getBoundingClientRect().left < list.getBoundingClientRect().right - 8) return false;
      let [left, right] = [list, pane];
      while (!left.parentElement.contains(pane)) left = left.parentElement;
      while (!right.parentElement.contains(list)) right = right.parentElement;
      return left.tagName !== right.tagName || left.className !== right.className;
    };
    for (const list of menus.length ? elements : []) {
      if (list.closest("nav, [role=navigation], dialog, [role=dialog]") || list.getBoundingClientRect().left < menus[0].getBoundingClientRect().right - 8) continue;
      const rows = [...list.children].filter((row) => visible(row) && (row.matches("a, button, [role=option], [role=row], tr") || row.querySelector("a, button")));
      const boxes = rows.map((row) => row.getBoundingClientRect());
      if (rows.length < 4 || boxes.some((box, index) => box.height < 24 || box.height > 200 || (index > 0 && box.top < boxes[index - 1].bottom - 2))) continue;
      if (!rows.some((row) => isMarked(row, rows)) || !panes.some((pane) => isBesideList(pane, list))) continue;
      note("Side menu, list and open record side by side", "open the record as its own page", list);
      break;
    }
  }
  const bars = innerWidth < 600 ? [] : elements.filter((element) => {
    if (element.closest("form, dialog, [role=dialog], [role=toolbar]")) return false;
    if (element.matches("[role=tablist]")) return element.getAttribute("aria-orientation") !== "vertical";
    if (!element.matches("[role=group], [role=radiogroup]")) return false;
    return element.querySelectorAll("[aria-pressed], [role=radio]").length > 1 || /filter/i.test(element.getAttribute("aria-label") ?? "");
  });
  for (const lower of bars) {
    const box = lower.getBoundingClientRect();
    const upper = bars.find((other) => {
      const above = other.getBoundingClientRect();
      return other !== lower && above.bottom <= box.top + 1 && box.top - above.top < 200 && Math.min(above.right, box.right) - Math.max(above.left, box.left) > 24;
    });
    if (upper && !lower.parentElement.querySelector("textarea, [contenteditable=true]")) note("Two rows of switches or filters", `under “${upper.getAttribute("aria-label") ?? "tabs"}”`, lower);
  }
  const root = document.documentElement;
  if (root.scrollWidth > root.clientWidth + 1) {
    const widest = elements.filter((element) => element.getBoundingClientRect().right > root.clientWidth + 1).at(-1) ?? document.body;
    note("Page scrolls sideways", `${root.scrollWidth - root.clientWidth} px too wide`, widest);
  }
  const text = elements.filter((element) => [...element.childNodes].some((node) => node.nodeType === 3 && node.data.trim()));
  const sizes = [...new Set(text.map((element) => Number.parseFloat(getComputedStyle(element).fontSize)))].sort((a, b) => a - b);
  return { found, sizes, words: document.body.innerText.trim().length };
};

const browser = await chromium.launch();
const views = await Promise.all([390, 768, 1280, 1600, 1920].map(async (width) => {
  const touch = width === 390;
  const context = await browser.newContext({ viewport: { width, height: touch ? 844 : width === 1920 ? 1080 : 900 }, hasTouch: touch, isMobile: touch, reducedMotion: "reduce", storageState: values.state });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load", timeout: 20_000 });
  await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(400);
  const shot = join(out, `${width}.png`);
  const measured = await page.evaluate(measure, touch);
  const hidden = await page.evaluate(() => {
    const frames = [...document.querySelectorAll("body *")].filter((element) => /auto|scroll/.test(getComputedStyle(element).overflowY) && element.clientHeight > innerHeight * 0.5 && element.clientWidth > innerWidth * 0.4);
    return Math.max(document.documentElement.scrollHeight - innerHeight, ...frames.map((element) => element.scrollHeight - element.clientHeight));
  });
  if (hidden > 0) {
    await page.setViewportSize({ width, height: Math.min(4000, page.viewportSize().height + hidden) });
    await page.waitForTimeout(300);
  }
  await page.screenshot({ path: shot });
  return { width, shot, landed: page.url(), ...measured };
})).catch((error) => {
  console.error(`Could not check the page: ${error.message.split("\n")[0]}`);
  process.exit(2);
});
await browser.close();

const groups = new Map();
for (const { width, found } of views) {
  for (const { kind, detail, where } of found) {
    const group = groups.get(`${kind}: ${detail}`) ?? { widths: new Set(), places: new Map() };
    group.widths.add(width);
    group.places.set(where, true);
    groups.set(`${kind}: ${detail}`, group);
  }
}
if (views[0].landed !== url) console.log(`Landed on ${views[0].landed}`);
for (const [name, { widths, places }] of [...groups].sort((a, b) => b[1].places.size - a[1].places.size)) {
  const shown = [...places.keys()].slice(0, 3).join(", ");
  console.log(`✗ ${name} · ${places.size} ${places.size === 1 ? "place" : "places"} at ${[...widths].join(", ")} · ${shown}`);
}
const sizes = views.map(({ sizes: list }) => list).sort((a, b) => b.length - a.length)[0];
console.log(`${sizes.length > 6 ? "?" : "✓"} Font sizes: ${sizes.join(", ")}`);
if (views.some(({ words }) => words < 20)) console.log("? The page is almost empty. Is it signed in and loaded?");
console.log(`${groups.size === 0 ? "✓ Nothing off the system." : `${groups.size} kinds of problem.`} Now look at each screenshot:`);
for (const { shot } of views) console.log(shot);
process.exitCode = groups.size > 0 ? 1 : 0;
