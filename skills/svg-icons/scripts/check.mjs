#!/usr/bin/env node
// Usage: node check.mjs <svg files or dirs...> [--out <dir>]
// Lints every icon, then renders a contact sheet (light + dark, 16-48px) to <out>/sheet.png
// and checks each icon's rendered bounds against the 2-22 live area.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const out = path.resolve(oi >= 0 ? args.splice(oi, 2)[1] : fs.mkdtempSync(path.join(os.tmpdir(), 'svg-icons-')));
const files = args.flatMap(a => fs.statSync(a).isDirectory()
  ? fs.readdirSync(a).filter(f => f.endsWith('.svg')).sort().map(f => path.join(a, f)) : [a]);
if (!files.length) { console.error('usage: node check.mjs <svg files or dirs...> [--out dir]'); process.exit(2); }

const ROOT = { viewBox: '0 0 24 24', width: '24', height: '24', fill: 'none', stroke: 'currentColor',
  'stroke-width': '1.75', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
const problems = [];
const icons = files.map(file => {
  const name = path.basename(file, '.svg');
  const src = fs.readFileSync(file, 'utf8').trim();
  const err = m => problems.push(`${name}: ${m}`);
  const root = src.match(/^<svg\b[^>]*>/)?.[0] ?? '';
  if (!root) err('file must start with <svg>');
  for (const [k, v] of Object.entries(ROOT)) {
    const got = root.match(new RegExp(`\\s${k}="([^"]*)"`))?.[1];
    if (got !== v) err(`root ${k}="${got ?? ''}" should be "${v}"`);
  }
  const body = src.slice(root.length);
  const animated = /<style/.test(body);
  for (const t of ['text', 'image', 'script', 'foreignObject', 'animate', 'animateTransform', 'animateMotion', 'set', 'filter'])
    if (new RegExp(`<${t}[\\s>/]`).test(body)) err(`<${t}> not allowed`);
  if (/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(body)) err('hard-coded colour: use currentColor + opacity');
  for (const m of body.matchAll(/\s(?:fill|stroke|stop-color)="([^"]+)"/g))
    if (!['none', 'currentColor'].includes(m[1]) && !m[1].startsWith(`url(#${name}-`)) err(`colour "${m[1]}": use currentColor or url(#${name}-…)`);
  if (/\sstroke-width=/.test(body)) err('child stroke-width: keep one weight on the root');
  for (const m of body.matchAll(/\d+\.\d{3,}/g)) { err(`too many decimals (${m[0]}): round to 2`); break; }
  for (const m of body.matchAll(/\sid="([^"]+)"/g)) if (!m[1].startsWith(`${name}-`)) err(`id "${m[1]}" must start with "${name}-"`);
  if (animated) {
    const css = body.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? '';
    if (!/prefers-reduced-motion:\s*reduce/.test(css)) err('animation needs @media (prefers-reduced-motion:reduce)');
    const pre = `an-${name}-`;
    for (const m of css.matchAll(/\.([a-z][\w-]*)/gi)) if (!m[1].startsWith(pre)) { err(`class .${m[1]} must start with ${pre}`); break; }
    for (const m of css.matchAll(/@keyframes\s+([\w-]+)/g)) if (!m[1].startsWith(pre)) err(`keyframes ${m[1]} must start with ${pre}`);
  }
  if (Buffer.byteLength(src) > (/<defs>/.test(body) ? (animated ? 3200 : 1600) : animated ? 2500 : 1200)) err(`${Buffer.byteLength(src)} bytes: simplify the paths`);
  return { name, src, animated };
});

const cell = (i, s) => `<figure${i.animated ? ' data-animated' : ''}><div class="row">${[16, 20, 24, 32, 48].map(px =>
  `<span style="width:${px}px;height:${px}px">${i.src.replace(/width="24" height="24"/, `width="${px}" height="${px}"`)}</span>`).join('')}</div><figcaption>${i.name}${i.animated ? ' ·' : ''}</figcaption></figure>`;
const panel = (cls, list) => `<section class="${cls}">${list.map(cell).join('')}</section>`;
const html = `<!doctype html><meta charset="utf-8"><title>icons</title><style>
body{margin:0;font:12px/1.3 ui-sans-serif,system-ui,-apple-system}
section{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;padding:16px}
.light{background:#fafaf9;color:#18181b}.dark{background:#111113;color:#ececf0}
figure{margin:0;padding:12px;border-radius:12px;background:color-mix(in srgb,currentColor 4%,transparent)}
.row{display:flex;align-items:center;gap:12px;height:52px}.row span{display:inline-flex}.row svg{width:100%;height:100%}
figcaption{opacity:.6;margin-top:6px}figure{cursor:copy}#report{display:none}
</style>${panel('light', icons)}${panel('dark', icons)}<pre id="report"></pre><script>
document.querySelectorAll('.light figure,.dark figure').forEach(f => f.onclick = () => {
  navigator.clipboard.writeText(f.querySelector('span:nth-child(3)').innerHTML); f.querySelector('figcaption').textContent += ' copied'; });
if (location.hash === '#check') {
document.getAnimations().forEach(a => a.cancel());
const out = [];
document.querySelectorAll('.light figure').forEach(f => {
  const svg = f.querySelector('span:last-child svg');
  let x0 = 99, y0 = 99, x1 = -99, y1 = -99;
  const inv = svg.getScreenCTM().inverse();
  svg.querySelectorAll('path,circle,ellipse,rect,line,polyline,polygon').forEach(el => {
    if (el.closest('[clip-path], clipPath, mask')) return;
    const m = inv.multiply(el.getScreenCTM()), len = el.getTotalLength(), pad = getComputedStyle(el).stroke !== 'none' ? 0.875 : 0;
    for (let i = 0; i <= 96; i++) {
      const p = el.getPointAtLength(len * i / 96).matrixTransform(m), x = p.x, y = p.y;
      x0 = Math.min(x0, x - pad); y0 = Math.min(y0, y - pad); x1 = Math.max(x1, x + pad); y1 = Math.max(y1, y + pad);
    }
  });
  const b = [x0, y0, x1, y1].map(v => +v.toFixed(1)), name = f.querySelector('figcaption').textContent.replace(' ·', '');
  if (Math.min(x0, y0) < 1.5 || Math.max(x1, y1) > 22.5) out.push(name + ': ink box ' + b.join(',') + ' leaves the 2-22 live area');
  else if (!f.hasAttribute('data-animated') && x1 - x0 < 12 && y1 - y0 < 12) out.push(name + ': ink box ' + b.join(',') + ' is small: icon will look light next to the set');
});
document.getElementById('report').textContent = JSON.stringify(out);
}
</script>`;
fs.mkdirSync(out, { recursive: true });
const sheet = path.join(out, 'sheet.html');
fs.writeFileSync(sheet, html);

const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright');
const browser = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ...(fs.existsSync(cache) ? fs.readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell'))
    .flatMap(d => fs.readdirSync(path.join(cache, d)).map(s => path.join(cache, d, s, 'chrome-headless-shell'))) : [])]
  .find(p => p && fs.existsSync(p));
if (browser) {
  const url = 'file://' + sheet, h = Math.ceil(icons.length / 6) * 112 * 2 + 80;
  execFileSync(browser, ['--headless', '--disable-gpu', '--hide-scrollbars', `--window-size=1240,${h}`,
    `--virtual-time-budget=1300`, `--screenshot=${path.join(out, 'sheet.png')}`, url], { stdio: 'ignore' });
  const dom = execFileSync(browser, ['--headless', '--disable-gpu', '--dump-dom', url + '#check'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const rep = dom.match(/<pre id="report">([\s\S]*?)<\/pre>/)?.[1];
  problems.push(...JSON.parse((rep || '[]').replace(/&quot;/g, '"').replace(/&amp;/g, '&')).map(s => s + ' (warn)'));
} else problems.push('no Chromium found: set CHROME=<path>; bounds unchecked, no sheet.png (warn)');

console.log(problems.length ? problems.join('\n') : 'all checks pass');
console.log(`${icons.length} icons · sheet: ${path.join(out, browser ? 'sheet.png' : 'sheet.html')}`);
process.exit(problems.some(p => !p.endsWith('(warn)')) ? 1 : 0);
