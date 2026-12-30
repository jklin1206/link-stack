import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { src } from '../lib/source.mjs';

const root = join(src, '..');
const design = readFileSync(join(root, 'DESIGN.md'), 'utf8');
const patterns = readdirSync(join(root, 'patterns'));
const linked = [...design.matchAll(/\]\(patterns\/([^)]+)\)/g)].map(([, name]) => name);

test('DESIGN.md is short, and its index has every pattern', () => {
  assert.ok(design.split(/\s+/).length < 700, 'Move a rule to a pattern, a check or a part');
  assert.deepEqual(linked.sort(), patterns.sort());
});

test('the rules name only parts that exist', () => {
  for (const name of patterns) {
    const text = readFileSync(join(root, 'patterns', name), 'utf8');
    for (const [, id = ''] of text.matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)) {
      if (/^(aria|data)-/.test(id)) continue;
      assert.ok(existsSync(join(src, 'components', id)), `${name} names ${id}`);
    }
  }
});
