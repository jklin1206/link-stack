import assert from 'node:assert/strict';
import { test } from 'node:test';
import { format, formats, missing, shortenMiddle } from '../src/components/format/format.ts';

const cases = /** @type {const} */ ([
  ['a missing amount is a dash', format.money(undefined), missing],
  ['a zero is a value', format.money(0), '$0'],
  ['cents stay together', format.money(1520.5), '$1,520.50'],
  ['money on a tile is short', format.money(1_234_567, 'USD', { short: true }), '$1.2M'],
  ['a short count', format.compact(48_214), '48.2K'],
  ['a loss has a real minus', format.change(-0.031), '−3.1%'],
  ['a gain has a plus', format.change(0.082), '+8.2%'],
  ['no change has no sign', format.change(0), '0%'],
  ['a little is not nothing', format.percent(0.0004), '<0.1%'],
  ['nearly all is not all', format.percent(0.9999), '99.9%'],
  ['one', format.plural(1, { one: '# order', other: '# orders' }), '1 order'],
  ['many', format.plural(12_480, { one: '# order', other: '# orders' }), '12,480 orders'],
  ['none', format.plural(0, { none: 'No orders', other: '# orders' }), 'No orders'],
  ['bytes go up a unit in time', format.bytes(999_950), '1 MB'],
  ['a time has two units', format.duration(84_200), '1m 24s'],
  ['a time rounds into the next unit', format.duration(3_599_900), '1h'],
  ['three names show in full', format.list(['Ana', 'Ben', 'Eli']), 'Ana, Ben, and Eli'],
  ['more names are counted', format.list(['Ana', 'Ben', 'Eli', 'Dana']), 'Ana, Ben, and 2 others'],
  [
    'a file keeps its end',
    shortenMiddle('harbor-january-final-approved.csv', 20).slice(-10),
    'proved.csv',
  ],
]);
for (const [name, got, want] of cases) test(`format: ${name}`, () => assert.equal(got, want));

test('format: another region, and a set time zone', () => {
  const german = formats({ locale: 'de-DE', timeZone: 'Europe/Berlin' });
  assert.equal(german.money(1520.5), '1.520,50\u00a0$');
  assert.equal(german.time('2027-01-14T23:30:00Z'), '0:30');
});
