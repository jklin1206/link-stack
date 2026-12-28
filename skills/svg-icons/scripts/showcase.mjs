#!/usr/bin/env node
// Usage: node showcase.mjs <out.html>  — agent avatars (every state), agent action icons, AI mark concepts; light/dark toggle.
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'ai-marks'), adir = path.join(root, 'agent-avatars');
const av = JSON.parse(fs.readFileSync(path.join(adir, 'avatars.json'), 'utf8'));
const cdir = path.join(root, 'agent-characters'), ch = JSON.parse(fs.readFileSync(path.join(cdir, 'characters.json'), 'utf8'));
const ACTIONS = ['plan', 'run', 'pause', 'browse', 'code', 'tool-call', 'web-search', 'memory', 'handoff', 'subagents', 'workflow', 'question', 'approve', 'schedule', 'done', 'failed'];
const big = (f, px) => fs.readFileSync(f, 'utf8').replace('width="24" height="24"', `width="${px}" height="${px}"`);
const marks = JSON.parse(fs.readFileSync(path.join(dir, 'marks.json'), 'utf8'));
const svg = (f, px) => fs.readFileSync(path.join(dir, f), 'utf8').replace('width="24" height="24"', `width="${px}" height="${px}"`);
const families = [...new Set(marks.map(m => m.family))];
const html = `<!doctype html><meta charset="utf-8"><title>AI marks</title><style>
:root{--bg:#fafaf9;--fg:#18181b;--card:#fff;--line:#e7e5e4;--mute:#71717a}
.dark{--bg:#0e0e10;--fg:#ececf0;--card:#18181b;--line:#27272a;--mute:#a1a1aa}
body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.45 ui-sans-serif,system-ui,-apple-system;transition:background .2s}
header{display:flex;justify-content:space-between;align-items:center;padding:28px 40px 8px}
h1{font-size:22px;margin:0;font-weight:600}h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--mute);margin:28px 40px 12px;font-weight:500}
button{font:inherit;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:999px;padding:6px 14px;cursor:pointer}
.matrix{display:grid;grid-template-columns:200px repeat(7,1fr);gap:8px;padding:0 40px;align-items:center}.matrix .cell{display:flex;justify-content:center;align-items:center;height:84px;background:var(--card);border:1px solid var(--line);border-radius:14px;cursor:copy}.matrix .head{color:var(--mute);font-size:12px;text-align:center}.matrix .who b{display:block}.matrix .who span{color:var(--mute);font-size:12px}
.actions{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;padding:0 40px}.actions div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 8px 10px;text-align:center;font-size:12px;color:var(--mute);cursor:copy}.actions svg{display:block;margin:0 auto 8px;color:var(--fg)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;padding:0 40px}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;cursor:copy}
.hero{display:flex;align-items:center;justify-content:center;height:120px;border-radius:12px;background:color-mix(in srgb,var(--fg) 3%,transparent);margin-bottom:14px}
.sizes{display:flex;gap:14px;align-items:center;margin-bottom:10px}
.name{font-weight:600}.idea{color:var(--mute);font-size:13px;margin-top:2px}
footer{padding:32px 40px;color:var(--mute);font-size:12px}
</style><header><h1>Agent icons</h1><button onclick="document.body.classList.toggle('dark')">Light / dark</button></header>
<h2>Agent characters (3D) · ${ch.characters.length} × ${ch.states.length} states</h2><div class="matrix"><div></div>${ch.states.map(st => `<div class="head">${st}</div>`).join('')}${ch.characters.map(a => `<div class="who"><b>${a.name}</b><span>${a.idea}</span></div>${ch.states.map(st => `<div class="cell" data-file="agent-characters/${a.name}-${st}.svg">${big(path.join(cdir, `${a.name}-${st}.svg`), 64)}</div>`).join('')}`).join('')}</div>
<h2>Agent avatars · ${av.avatars.length} concepts × ${av.states.length} states</h2><div class="matrix"><div></div>${av.states.map(st => `<div class="head">${st}</div>`).join('')}${av.avatars.map(a => `<div class="who"><b>${a.name}</b><span>${a.idea}</span></div>${av.states.map(st => `<div class="cell" data-file="agent-avatars/${a.name}-${st}.svg">${big(path.join(adir, `${a.name}-${st}.svg`), 52)}</div>`).join('')}`).join('')}</div>
<h2>Agent actions</h2><div class="actions">${ACTIONS.map(n => `<div data-file="icons/${n}.svg">${big(path.join(root, 'icons', n + '.svg'), 32)}${n}</div>`).join('')}</div>
<h2 style="margin-top:44px">AI marks · ${marks.length} concepts</h2>
${families.map(f => `<h2>${f}</h2><div class="grid">${marks.filter(m => m.family === f).map(m => `<div class="card" data-name="${m.name}">
<div class="hero">${svg(`${m.name}-live.svg`, 72)}</div><div class="sizes">${[16, 20, 24, 32].map(px => svg(`${m.name}.svg`, px)).join('')}</div>
<div class="name">${m.name}</div><div class="idea">${m.idea}</div></div>`).join('')}</div>`).join('')}
<footer>Click a card to copy its static SVG. Files: ai-marks/&lt;name&gt;.svg (static) and &lt;name&gt;-live.svg (animated).</footer>
<script>document.querySelectorAll('[data-file]').forEach(c=>c.onclick=()=>{navigator.clipboard?.writeText(c.querySelector('svg').outerHTML);c.style.outline='2px solid currentColor'});document.querySelectorAll('.card').forEach(c=>c.onclick=()=>{navigator.clipboard?.writeText(c.querySelector('.sizes svg:nth-child(3)').outerHTML);c.querySelector('.name').textContent=c.dataset.name+' · copied'})</script>`;
fs.writeFileSync(process.argv[2] || 'ai-marks.html', html);
console.log('wrote', process.argv[2] || 'ai-marks.html');
