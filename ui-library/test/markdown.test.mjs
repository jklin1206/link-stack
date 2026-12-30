import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  plainText,
  readInline,
  readMarkdown,
  safeHref,
} from '../src/components/markdown/readMarkdown.ts';

test('only web, mail and app addresses are links', () => {
  for (const href of [
    'https://a.example/x',
    'http://a.example',
    'mailto:a@b.example',
    '/orders/1',
    '#top',
  ]) {
    assert.equal(safeHref(href), href);
  }
  for (const href of [
    'javascript:alert(1)',
    'JAVASCRIPT:x',
    'data:text/html,x',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    ' https://a.example',
    'vbscript:x',
    'orders',
  ]) {
    assert.equal(safeHref(href), undefined, href);
  }
  assert.deepEqual(readInline('[go](javascript:alert(1))'), ['go']);
  assert.deepEqual(readInline('<script>x</script>'), ['<script>x</script>']);
});

test('the marks inside a line', () => {
  assert.deepEqual(readInline('a **b _c_** ~~d~~ `*e*`'), [
    'a ',
    { type: 'strong', children: ['b ', { type: 'em', children: ['c'] }] },
    ' ',
    { type: 'del', children: ['d'] },
    ' ',
    { type: 'code', text: '*e*' },
  ]);
  assert.deepEqual(readInline('snake_case_name and 2 * 3 * 4'), ['snake_case_name and 2 * 3 * 4']);
});

test('blocks: headings, nested and task lists, quotes, code, tables, rules', () => {
  const blocks = /** @type {any[]} */ (
    readMarkdown(
      '# Title\n\nText\n\n- [x] done\n- open\n  1. inner\n\n> quoted\n\n```js\nconst a = 1;\n```\n\n| Item | Cost |\n| --- | ---: |\n| Mill | $38 |\n\n---',
    )
  );
  assert.deepEqual(
    blocks.map((block) => block.type),
    ['heading', 'paragraph', 'list', 'quote', 'code', 'table', 'rule'],
  );
  const list = blocks[2];
  assert.equal(list.items[0].checked, true);
  assert.equal(list.items[1].blocks[1].type, 'list');
  assert.deepEqual(blocks[5].align, [undefined, 'right']);
});

test('a text that still grows never shows a raw mark', () => {
  const whole =
    '## Plan\n\nTwo **bold words** and `code`, a [link](https://a.example) and ~~old~~.\n\n- [ ] one *thing*\n1. two\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n```\nx\n```\n';
  for (let end = 1; end <= whole.length; end += 1) {
    const blocks = readMarkdown(whole.slice(0, end), { open: true });
    const seen = JSON.stringify(blocks, (key, value) =>
      key === 'code' || key === 'type' ? undefined : value,
    );
    assert.doesNotMatch(seen, /\*|##|~~|`|\]\(|\| ---|\[ \]/, `at ${end}: ${whole.slice(0, end)}`);
  }
});

test('plain words for a title', () => {
  assert.equal(plainText('## **Late** orders\n\n- [PO 1](/orders/1)'), 'Late orders PO 1');
});
