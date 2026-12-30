import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { readSource, src } from '../lib/source.mjs';
import { offScale, scales } from '../lint/scales.mjs';

test('every space, text size and corner is a step of its scale', () => {
  const site = readdirSync(join(src, 'site'))
    .filter((name) => name.endsWith('.css'))
    .map((name) => [name, readFileSync(join(src, 'site', name), 'utf8')]);
  const sheets = [...Object.entries(readSource()), ...site].filter(([name]) =>
    name?.endsWith('.css'),
  );
  assert.ok(sheets.length > 100);
  const wrong = sheets.flatMap(([file, css = '']) =>
    [...css.matchAll(/^\s*([\w-]+):([^;{}]+);/gm)].flatMap(([, name = '', value = '']) =>
      offScale(name, value).map(
        ({ size, scale, steps }) => `${file}: ${name} ${size} is not a ${scale} step (${steps})`,
      ),
    ),
  );
  assert.deepEqual(wrong, []);
});

test('patterns/spacing.rules.md lists the steps of the scales', () => {
  const text = readFileSync(join(src, '../patterns/spacing.rules.md'), 'utf8');
  for (const [name, { steps }] of Object.entries(scales)) {
    const row = text.split('\n').find((line) => line.toLowerCase().startsWith(`| ${name}`));
    const listed = [...(row?.split('|')[2] ?? '').matchAll(/\d+/g)].map(Number);
    assert.deepEqual(
      listed,
      steps.filter((step) => step > 0),
      name,
    );
  }
});

const inTicks = (cell = '') => [...cell.matchAll(/`([^`]+)`/g)].map(([, text]) => text);

test('the colors in patterns/look.rules.md are those of base.css', () => {
  const css = readFileSync(join(src, 'base/base.css'), 'utf8');
  const look = readFileSync(join(src, '../patterns/look.rules.md'), 'utf8');
  const rows = look.split('\n').filter((line) => line.startsWith('| `--part-'));
  assert.ok(rows.length > 0);
  for (const row of rows) {
    const [names = [], ...values] = row.split('|').slice(1, 4).map(inTicks);
    for (const [at, theme] of ['light', 'dark'].entries()) {
      const block = css.split(`[data-part-theme='${theme}'] {`)[1]?.split('\n}')[0] ?? '';
      const held = names.map((name) => block.match(new RegExp(`${name}: ([^;]+);`))?.[1]);
      assert.deepEqual(values[at], held, `${names} in ${theme}`);
    }
  }
});
