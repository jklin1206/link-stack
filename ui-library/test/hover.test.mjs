import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src/ui/', import.meta.url));

/**
 * The selectors of rules that draw something on hover outside a hover query.
 * @param {string} css
 */
function sticking(css) {
  /** @type {string[]} */
  const found = [];
  /** @type {string[]} */
  const open = [];
  let text = '';
  for (const letter of css.replace(/\/\*.*?\*\//gs, '')) {
    if (letter === '{') {
      open.push(text.trim());
      text = '';
    } else if (letter === '}') {
      const name = open.pop() ?? '';
      const draws = /(^|;)\s*(background|color|box-shadow|text-decoration|filter)[\w-]*\s*:/;
      if (name.includes(':hover') && draws.test(text) && !open.some(isQuery))
        found.push(name.replace(/\s+/g, ' '));
      text = '';
    } else text += letter;
  }
  return found;
}
const isQuery = (/** @type {string} */ name) =>
  name.startsWith('@media') && name.includes('hover: hover');

test('nothing changes on a hover that a finger leaves behind', () => {
  const wrong = readdirSync(src)
    .filter((name) => name.endsWith('.css'))
    .flatMap((name) =>
      sticking(readFileSync(`${src}${name}`, 'utf8')).map((rule) => `${name}: ${rule}`),
    );
  assert.deepEqual(wrong, []);
});
