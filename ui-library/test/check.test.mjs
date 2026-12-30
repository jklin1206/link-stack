import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/ui.mjs', import.meta.url));
/** @param {string[]} args */
const ui = (...args) => spawnSync('node', [bin, ...args], { encoding: 'utf8' });
let app = '';

before(() => {
  app = mkdtempSync(join(tmpdir(), 'ui-check-'));
  assert.equal(ui('add', 'queue', '--to', join(app, 'ui')).status, 0);
});
after(() => rmSync(app, { recursive: true }));

/** The rules that one file breaks. @param {string} name @param {string} text */
const broken = (name, text) => {
  writeFileSync(join(app, name), text);
  const { findings } = JSON.parse(ui('check', app, '--json').stdout);
  rmSync(join(app, name));
  return findings.map((/** @type {{ rule: string, line: number }} */ one) => one.rule);
};

/** @type {[string, string, string[]][]} */
const styles = [
  ['a part', '.part-queue { padding: 8px }', ['restyled-part']],
  ['a part inside the app', '.page .part-button:hover { opacity: 1 }', ['restyled-part']],
  [
    'a bare element in a part',
    '.page { .part-table { td { color: inherit } } }',
    ['restyled-part'],
  ],
  ['a part, nested with &', '.part-table { &[data-wide] { gap: 8px } }', ['restyled-part']],
  ['a color', '.page { color: #333; background: rgb(0 0 0 / 10%) }', ['raw-color', 'raw-color']],
  ['a color by its name', '.page { border: 1px solid red }', ['raw-color']],
  [
    'a size by feel',
    '.page { padding: 13px 16px; font: 500 15px/20px x }',
    ['off-scale', 'off-scale'],
  ],
  ['a color with a rare name', '.page { color: rebeccapurple }', ['raw-color']],
  ['a part by its element', '.orders td { padding: 8px }', ['restyled-part']],
  ['a part by the start of its class', ".orders [class^='part-'] { gap: 8px }", ['restyled-part']],
  ['capitals', '.page h2 { text-transform: uppercase }', ['capitals']],
];
for (const [name, css, rules] of styles) {
  test(`check finds ${name}`, () => assert.deepEqual(broken('app.css', css), rules));
}

/** @type {[string, string][]} */
const fine = [
  ['the place of a part', '.page > .part-queue { grid-column: 2; margin-top: 16px; width: 100% }'],
  ['a variable on a part', '.part-queue { --part-pad: 12px }'],
  ['the content of a card', '.page .part-panel { padding: 24px; display: grid }'],
  ['an own class inside a part', '.part-page .orders h2 { font-size: 20px }'],
  ['a part only looked for', '.orders:has(.part-tag) { gap: 8px }'],
  ['a color with a name', ':root { --stage-won: #0b6272 } .won { color: var(--stage-won) }'],
  ['a white space', '.page { white-space: nowrap; background: url(a.svg#fff) }'],
  ['a reason', '.map {\n  /* part-ok: the map maker sets this color */\n  color: #333;\n}'],
  ['a comment', '/* .part-queue { color: #333 } */'],
  ['the height of a line', '.page { font: 14px / 22px system-ui }'],
  ['the word in a text', '.page::after { content: "uppercase" }'],
  ['a reset', 'button, table { font: inherit }'],
  ['print', '@media print { .part-side-menu { display: none } }'],
];
for (const [name, css] of fine) {
  test(`check allows ${name}`, () => assert.deepEqual(broken('app.css', css), []));
}

/** @type {[string, string, string[]][]} */
const code = [
  ['a bare control', '<button onClick={() => go(a > 1)}>Go</button>', ['raw-control']],
  ['a press on a box', '<div onClick={open}>x</div>', ['press-on-box']],
  ['a tab order', '<a href="/" tabIndex={2}>x</a>', ['tab-order']],
  ['a color inline', "<i style={{ color: '#333', padding: 13 }} />", ['raw-color', 'off-scale']],
  ['a color in a class', '<i className="text-[#333]" />', ['raw-color']],
  ['a number by hand', 'n.toLocaleString()', ['own-format']],
  ['a browser box', "window.confirm('Delete?')", ['browser-box']],
  ['a part by hand', 'export function Toast() { return null }', ['homemade-part']],
  [
    'a style on a part',
    "import { Button } from './ui/Controls';\n<Button style={{ height: 60, marginTop: 8 }} />",
    ['restyled-part'],
  ],
  ['a tab order on a part', '<TextField tabIndex={2} />', ['tab-order']],
  ['another name for it', 'const Modal = () => null', ['homemade-part']],
];
for (const [name, text, rules] of code) {
  test(`check finds ${name}`, () => assert.deepEqual(broken('App.tsx', text), rules));
}
for (const [name, text] of [
  ['a file input', '<input type="file" onChange={read} />'],
  ['a box that only stops a press', '<div onClick={(event) => event.stopPropagation()}>x</div>'],
  ['a wrapper of the part', "import { Toaster } from './ui/Toaster';\nconst Toaster = 1;"],
  ['a time in another zone', "d.toLocaleString('en', { timeZone: zone })"],
  ['a control in a text', "const code = '<button>Copy</button>';"],
  [
    'the place of a part',
    "import { Queue } from './ui/Queue';\n<Queue style={{ marginTop: 8 }} />",
  ],
  ['a color that is compared', "<i style={{ color: tone === 'gray' ? soft : ink }} />"],
  ['an address in text', "const at = 'https://x.y'; // <button>"],
]) {
  test(`check allows ${name}`, () => assert.deepEqual(broken('App.tsx', text ?? ''), []));
}

for (const [name, text] of [
  ['a control inside a text', 'const code = "Use <button>Copy</button> here";'],
  [
    'an own file with the name of a part',
    "import { Row } from './Controls';\n<Row style={{ height: 60 }} />",
  ],
]) {
  test(`check allows ${name}`, () => assert.deepEqual(broken('App.tsx', text ?? ''), []));
}

test('check finds a class of the app that restyles the part it stands on', () => {
  const text =
    'import { Button } from \'./ui/Controls\';\nexport const Go = () => <Button className="wide" />;';
  writeFileSync(join(app, 'Go.tsx'), text);
  assert.deepEqual(broken('app.css', '.wide { height: 60px; margin-top: 8px }'), ['restyled-part']);
  rmSync(join(app, 'Go.tsx'));
});

test('check reads one file, and the files of the app beside the copies', () => {
  writeFileSync(join(app, 'package.json'), '{}');
  writeFileSync(join(app, 'ui/mine.css'), '.part-queue { opacity: 0.9 }');
  assert.match(ui('check', join(app, 'ui/mine.css')).stdout, /^restyled-part/);
  assert.match(ui('check', app).stdout, /^restyled-part/);
  rmSync(join(app, 'ui/mine.css'));
  rmSync(join(app, 'package.json'));
});

test('check finds a line taken out of a copy, and a change in its code', () => {
  /** @type {[string, (text: string) => string][]} */
  const changes = [
    ['ui/Queue.css', (text) => text.replace(/^\s+padding.*\n/m, '')],
    ['ui/Queue.tsx', (text) => `${text}export const more = 1;\n`],
  ];
  for (const [name, change] of changes) {
    const text = readFileSync(join(app, name), 'utf8');
    writeFileSync(join(app, name), change(text));
    assert.match(ui('check', app).stdout, /^edited-part \(1\)/, name);
    writeFileSync(join(app, name), text);
  }
});

test('check finds a copied part whose styles were changed, and not one that was only formatted', () => {
  const extra = join(app, 'ui/Queue.css');
  appendFileSync(extra, '\n\n');
  assert.equal(ui('check', app).status, 0);
  appendFileSync(extra, '.part-queue { opacity: 0.9 }\n');
  const { status, stdout } = ui('check', app);
  assert.equal(status, 1);
  assert.match(stdout, /^edited-part \(1\)[^]*Queue\.css:\d+/);
});

test('check leaves an app without parts alone', () => {
  const folder = join(app, 'other');
  mkdirSync(folder);
  writeFileSync(join(folder, 'a.css'), 'a { color: #333 }');
  const { status, stdout } = ui('check', folder);
  assert.equal(status, 0);
  assert.match(stdout, /^No parts/);
  assert.equal(ui('check', join(app, 'missing')).status, 1);
});
