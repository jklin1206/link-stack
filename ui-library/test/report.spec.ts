import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  return page.locator('.stage').first();
};

test('report table: a caption, headings for rows and columns, subtotals and a total', async ({
  page,
}) => {
  const stage = await open(page, 'report-table');
  const table = stage.getByRole('table', { name: 'Spend by supplier, December' });
  await expect(table.locator('caption')).toHaveText('Spend by supplier, December');
  await expect(table.locator('thead th[scope="col"]')).toHaveCount(6);
  await expect(table.locator('th[scope="rowgroup"]')).toHaveText(['Tooling', 'Safety equipment']);
  const row = (name: string) =>
    table.getByRole('row').filter({ has: page.getByRole('rowheader', { name, exact: true }) });
  await expect(row('Kestrel Supply').getByRole('cell')).toHaveText([
    '9',
    '$12,210',
    '$13,800',
    '−11.5%',
    '96%',
  ]);
  await expect(row('Subtotal for Tooling').getByRole('cell')).toHaveText([
    '23',
    '$30,630',
    '$30,900',
    '−0.9%',
    '',
  ]);
  await expect(table.locator('tfoot').getByRole('cell').nth(1)).toHaveText('$35,970');
  await expect(row('Alder & Sons Protective Wear').getByText('No value')).toHaveCount(3);
  const cell = row('Harbor Tooling').getByRole('cell').first();
  await expect(cell).toHaveCSS('text-align', 'right');
  await expect(stage.getByRole('button')).toHaveCount(0);
});

test('report table: too narrow for its columns, the first one stays, by mouse and keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 570, height: 844 });
  await page.goto('/#report-table/full');
  const region = page.getByRole('region', { name: 'Spend by supplier, December' });
  const name = page.getByRole('rowheader', { name: 'Harbor Tooling' });
  const group = page.getByText('Safety equipment', { exact: true });
  const left = async () => [(await name.boundingBox())!.x, (await group.boundingBox())!.x];
  const before = await left();
  await region.focus();
  const ended = region.evaluate(
    (box) =>
      new Promise((done) =>
        box.addEventListener('scrollend', () => done(box.scrollLeft), { once: true }),
      ),
  );
  await page.keyboard.press('ArrowRight');
  expect(await ended).toBeGreaterThan(0);
  await region.hover();
  await page.mouse.wheel(600, 0);
  await expect
    .poll(() => region.evaluate((box) => box.scrollWidth - box.clientWidth - box.scrollLeft))
    .toBeLessThan(1);
  expect(await left()).toEqual(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('stat compare: both figures, the change in words, and no earlier period', async ({ page }) => {
  const stage = await open(page, 'stat-compare');
  const card = stage.locator('.part-stat-compare').first();
  await expect(card.getByRole('term')).toHaveText(['December', 'November']);
  await expect(card.getByRole('definition')).toHaveText(['$35,970', '$35,280']);
  await expect(card.getByText('Up $690 (2%) from November')).toBeVisible();
  const first = page.locator('.part-stat-compare', { hasText: 'new supplier' });
  await expect(first.getByRole('definition')).toHaveText(['2']);
  await expect(first.getByText('No earlier period to compare')).toBeVisible();
});

for (const theme of ['light', 'dark'] as const)
  test(`table: the open row has its fill and its mark, and no stripe, in ${theme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    const stage = await open(page, 'table-screen');
    await stage.getByRole('button', { name: 'Harbor Tooling', exact: true }).last().click();
    const row = stage.locator('tr[aria-current="true"]');
    await expect(row).toHaveCount(1);
    await expect(row.locator('> :first-child')).toHaveCSS('box-shadow', 'none');
    const other = stage.locator('tbody tr:not([aria-current])').first();
    const fill = (at: typeof row) => at.evaluate((tr) => getComputedStyle(tr).backgroundColor);
    expect(await fill(row)).not.toBe(await fill(other));
  });
