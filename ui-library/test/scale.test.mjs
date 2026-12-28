import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const scales = {
  spacing: {
    of: /^(padding|margin|gap|row-gap|column-gap|--part-pad)/,
    steps: [0, 1, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96],
  },
  text: { of: /^font(-size)?$/, steps: [12, 13, 14, 16, 20, 24, 28, 32] },
  corners: { of: /radius/, steps: [0, 1, 2, 4, 6, 8, 12, 16, 24, 999] },
};

test('every space, text size and corner is a step of its scale in DESIGN.md', () => {
  const wrong = ['ui', 'site'].flatMap((folder) =>
    readdirSync(`${src}${folder}`)
      .filter((name) => name.endsWith('.css'))
      .flatMap((name) => {
        const css = readFileSync(`${src}${folder}/${name}`, 'utf8');
        return [...css.matchAll(/^\s*([\w-]+):([^;{}]+);/gm)].flatMap(([, key = '', value = '']) =>
          Object.entries(scales)
            .filter(([, { of }]) => of.test(key))
            .flatMap(([scale, { steps }]) =>
              [...value.matchAll(/([\d.]+)px/g)]
                .filter(([, size]) => !steps.includes(Number(size)))
                .map(([size]) => `${name}: ${key} ${size} is not a ${scale} step (${steps})`),
            ),
        );
      }),
  );
  assert.deepEqual(wrong, []);
});

const inTicks = (cell = '') => [...cell.matchAll(/`([^`]+)`/g)].map(([, text]) => text);

test('the colors under Look in DESIGN.md are those of base.css', () => {
  const css = readFileSync(`${src}ui/base.css`, 'utf8');
  const design = readFileSync(`${src}../DESIGN.md`, 'utf8');
  const look = design.split('\n## Look\n')[1]?.split('\n## ')[0] ?? '';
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
