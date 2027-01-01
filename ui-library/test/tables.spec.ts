import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });
const phone = { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true };

const open = async (page: Page, id: string, nth = 0) => {
  await page.goto(`/#${id}`);
  const stage = page.locator('.stage').nth(nth);
  await stage.scrollIntoViewIfNeeded();
  return stage;
};
const state = async (page: Page, name: string, wide = 0) => {
  await page.goto(`/test/states.html?state=${name}&wide=${wide}`);
  return page.locator('body');
};
const box = async (locator: Locator) => (await locator.boundingBox())!;
/** How far the content of a table reaches past what is in view. */
const cut = (region: Locator) => region.evaluate((el) => el.scrollWidth - el.clientWidth);
const fill = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);
const pick = (page: Page, name: string) => page.getByRole('checkbox', { name: `Choose ${name}` });

test.describe('On a phone', () => {
  test.use(phone);
  test('a row takes two lines, and no column is cut off', async ({ page }) => {
    const stage = await open(page, 'table', 2);
    expect(await cut(stage.getByRole('region', { name: 'Parts' }))).toBeLessThan(1);
    const row = stage.locator('tbody tr').nth(1);
    const [name, price, stock] = await Promise.all(
      [row.getByText('P-1037'), row.getByText('$57'), row.getByText('137')].map(box),
    );
    expect(Math.abs(name!.y - price!.y)).toBeLessThan(3);
    expect(stock!.y).toBeGreaterThan(name!.y + 10);
    expect(price!.x + price!.width).toBeGreaterThan(300);
    const label = await row
      .locator('td', { hasText: '137' })
      .evaluate((el) => getComputedStyle(el, '::before').content);
    expect(label).toContain('In stock');
    await expect(row.getByText('Reno')).toBeInViewport();
  });
  test('the heads that sort stay, 44 px high, and no checkbox lies over one', async ({ page }) => {
    const stage = await open(page, 'table', 0);
    const sort = stage.getByRole('button', { name: 'Order' });
    expect((await box(sort)).height).toBeGreaterThanOrEqual(44);
    const at = await box(sort);
    const hit = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x!, y!)?.closest('button')?.textContent,
      [at.x + 1, at.y + at.height / 2],
    );
    expect(hit).toBe('Order');
    await sort.tap();
    await expect(stage.getByRole('status')).toHaveText('Sorted by Order, ascending');
  });
  test('a report fits without a sideways scroll', async ({ page }) => {
    const stage = await open(page, 'report-table');
    expect(await cut(stage.getByRole('region'))).toBeLessThan(1);
    const row = stage.locator('tr', { hasText: 'Harbor Tooling' });
    for (const value of ['14', '$18,420', '$17,100', '+7.7%', '93%']) {
      await expect(row.getByText(value)).toBeInViewport();
    }
  });
  test('a comparison shows each choice with every fact', async ({ page }) => {
    const stage = await open(page, 'compare-table');
    const items = stage.getByRole('listitem');
    await expect(items).toHaveCount(3);
    await expect(items.nth(1)).toContainText('$1,484');
    await expect(items.nth(1)).toContainText('On time 96%');
    for (const item of await items.all()) {
      const { x, width } = await box(item);
      expect(x + width).toBeLessThanOrEqual(390);
    }
    await items.nth(2).getByRole('button', { name: 'Choose Hallam' }).tap();
    await expect(items.nth(2).getByRole('button')).toHaveText('Chosen');
  });
  test('once rows are chosen, a tap on a row chooses it and does not open', async ({ page }) => {
    await state(page, 'table-choose', 360);
    await page.getByRole('checkbox', { name: 'Choose Kestrel Supply' }).tap();
    await page.getByRole('cell', { name: 'Hallam Industrial', exact: true }).tap();
    await expect(page.getByRole('checkbox', { name: 'Choose Hallam Industrial' })).toBeChecked();
    await expect(page.locator('tr[aria-current]')).toHaveCount(0);
  });
});

test.describe('Columns', () => {
  test('loading rows stand in the real columns, so nothing jumps', async ({ page }) => {
    const stage = await state(page, 'table-arrives', 900);
    const places = () =>
      stage
        .locator('thead th, tbody tr:first-child td')
        .evaluateAll((all) => all.map((el) => [el.getBoundingClientRect().x, el.clientHeight]));
    const before = await places();
    expect((await box(stage.locator('thead th').first())).width).toBeGreaterThanOrEqual(200);
    await stage.getByRole('button', { name: 'Arrive' }).click();
    await expect(stage.getByText('Spelt', { exact: true })).toBeVisible();
    expect(await places()).toEqual(before);
  });
  test('figures have the same decimals', async ({ page }) => {
    const stage = await state(page, 'table-links');
    await expect(stage.locator('td[data-number]')).toHaveText(['$4.00', '$3.50', '$5.00']);
  });
  test('a long address breaks at the @ or a dot', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const stage = await state(page, 'table-links');
    const lines = await stage.getByText('harborsidebakery').evaluate((el) => {
      const range = document.createRange();
      const tops = new Map<number, string>();
      for (const node of el.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE) continue;
        range.selectNodeContents(node);
        const top = Math.round(range.getBoundingClientRect().top);
        tops.set(top, (tops.get(top) ?? '') + node.textContent);
      }
      return [...tops.values()];
    });
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines.slice(1)) expect(line).toMatch(/^[@.]/);
  });
});

test.describe('Rows that are links', () => {
  test('a middle click and Cmd click open a new page, a press follows it', async ({
    page,
    context,
  }) => {
    const stage = await state(page, 'table-links');
    const cell = stage.getByText('oat@mill.example');
    for (const how of [{ button: 'middle' as const }, { modifiers: ['ControlOrMeta' as const] }]) {
      for (const target of [cell, stage.getByRole('link', { name: 'Oat' })]) {
        const [other] = await Promise.all([context.waitForEvent('page'), target.click(how)]);
        await other.waitForURL(/#oat$/);
        await other.close();
      }
    }
    expect(page.url()).not.toContain('#oat');
    await cell.click();
    await expect(page).toHaveURL(/#oat$/);
  });
});

test.describe('Choosing', () => {
  test('by mouse: rows open until the person chooses, then a press chooses', async ({ page }) => {
    await state(page, 'table-choose', 1000);
    await page.getByRole('button', { name: 'Kestrel Supply', exact: true }).click();
    await expect(page.locator('tr[aria-current="true"]')).toContainText('Kestrel Supply');
    await pick(page, 'Hallam Industrial').click();
    await expect(page.getByRole('button', { name: 'Kestrel Supply', exact: true })).toHaveCount(0);
    await page.getByRole('cell', { name: 'Reno' }).click();
    await expect(pick(page, 'Kestrel Supply')).toBeChecked();
    await page
      .getByRole('cell', { name: 'Pike & Sons', exact: true })
      .click({ modifiers: ['Shift'] });
    await expect(pick(page, 'Northline Safety')).toBeChecked();
    await expect(page.getByText('4 chosen')).toBeVisible();
  });
  test('Shift and Space choose the rows between', async ({ page }) => {
    await state(page, 'table-choose', 1000);
    await pick(page, 'Harbor Tooling').press('Space');
    await pick(page, 'Hallam Industrial').press('Shift+Space');
    await expect(page.getByText('3 chosen')).toBeVisible();
  });
  test('Escape on a box ends the choice', async ({ page }) => {
    await state(page, 'table-choose', 1000);
    await pick(page, 'Harbor Tooling').press('Space');
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0);
  });
  test('choosing all that shows keeps the choice of rows that do not', async ({ page }) => {
    await state(page, 'table-choose', 1000);
    await pick(page, 'Harbor Tooling').click();
    await page.getByLabel('Search').fill('kestrel');
    await page.getByRole('checkbox', { name: 'Choose all' }).click();
    await page.getByLabel('Search').fill('');
    await expect(pick(page, 'Harbor Tooling')).toBeChecked();
    await expect(pick(page, 'Kestrel Supply')).toBeChecked();
    await expect(page.getByText('2 chosen')).toBeVisible();
  });
  test('Escape in the bar ends the choice', async ({ page }) => {
    await state(page, 'table-choose', 1000);
    await pick(page, 'Harbor Tooling').click();
    await page.getByRole('button', { name: 'Export' }).press('Escape');
    await expect(page.getByRole('toolbar', { name: 'Chosen items' })).toBeHidden();
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(0);
  });
  test('a near miss at a checkbox ticks it', async ({ page }) => {
    await state(page, 'table-choose', 1000);
    const cell = page.locator('tbody .part-pick').nth(2);
    await cell.click({ position: { x: 26, y: 5 } });
    await expect(cell.getByRole('checkbox')).toBeChecked();
    await expect(page.locator('tr[aria-current]')).toHaveCount(0);
  });
  test('the dots of a row hold its actions', async ({ page }) => {
    await state(page, 'table-choose', 1000);
    await page.getByRole('button', { name: 'More for Kestrel Supply' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Ask for prices' }).click();
    await expect(page.getByText('Asked Kestrel Supply')).toBeVisible();
  });
  for (const wide of [1000, 360]) {
    test(`at ${wide} the bar ends below the last row`, async ({ page }) => {
      await page.setViewportSize({ width: wide + 48, height: 700 });
      await state(page, 'table-choose', wide);
      await pick(page, 'Harbor Tooling').click();
      const toolbar = page.getByRole('toolbar');
      await expect(toolbar).toBeVisible();
      await page.locator('main').evaluate((main) => main.scrollTo(0, main.scrollHeight));
      const row = await box(page.locator('tbody tr').last());
      expect(row.y + row.height).toBeLessThanOrEqual((await box(toolbar)).y + 1);
    });
  }
  test('a row shows that it is pressed', async ({ page }) => {
    const stage = await open(page, 'table', 1);
    const row = stage.locator('tbody tr').first();
    await row.hover();
    const rest = await fill(row);
    await page.mouse.down();
    await expect.poll(() => fill(row)).not.toBe(rest);
    await page.mouse.up();
  });
});

test.describe('Heads and states', () => {
  test('no result names the filter, and offers to clear it', async ({ page }) => {
    await state(page, 'table-choose', 1000);
    await page.getByLabel('Search').fill('zzz');
    await expect(page.getByText('Nothing fits “zzz”.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).press('Enter');
    await expect(page.getByLabel('Search')).toHaveValue('');
    await expect(page.locator('tbody tr')).toHaveCount(5);
  });
  test('the sort arrow shows on hover and focus, and stays', async ({ page }) => {
    const stage = await open(page, 'table', 2);
    const head = stage.getByRole('button', { name: 'Part', exact: true });
    const arrow = head.locator('svg');
    await expect(arrow).toHaveCSS('opacity', '0');
    await head.hover();
    await expect(arrow).not.toHaveCSS('opacity', '0');
    await page.mouse.move(0, 0);
    await stage.getByRole('button', { name: 'Number' }).focus();
    await page.keyboard.press('Tab');
    await expect(arrow).not.toHaveCSS('opacity', '0');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(arrow).toHaveCSS('opacity', '1');
    await expect(stage.getByRole('status')).toHaveText('Sorted by Part, ascending');
  });
  for (const width of [1100, 390]) {
    test(`at ${width} the heads stay under the page's own scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      const stage = await state(page, 'table-sticks', width > 520 ? 1000 : 0);
      await page.mouse.wheel(0, 900);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
      const sort = stage.getByRole('button', { name: 'Loaf' });
      expect((await box(sort)).y).toBeLessThan(60);
      expect((await box(sort)).y).toBeGreaterThanOrEqual(0);
    });
  }
  test('a wide table fades where more is, and keeps its first column', async ({ page }) => {
    const stage = await state(page, 'table-links', 560);
    const panel = stage.locator('.part-table');
    await expect(panel).toHaveAttribute('data-right', '');
    const first = stage.getByRole('link', { name: 'Oat' });
    const left = (await box(first)).x;
    await stage.getByRole('region').evaluate((el) => el.scrollTo(2000, 0));
    await expect(panel).not.toHaveAttribute('data-right', '');
    expect((await box(first)).x).toBeCloseTo(left, 0);
  });
  test('when a reload fails the rows stay, dimmed, under the problem', async ({ page }) => {
    const stage = await state(page, 'table-reload');
    await stage.getByRole('button', { name: 'Load again' }).click();
    const alert = stage.getByRole('alert');
    await expect(alert).toContainText('did not load');
    const rows = stage.locator('tbody tr');
    await expect(rows).toHaveCount(3);
    expect((await box(alert)).y).toBeLessThan((await box(rows.first())).y);
    await expect(stage.locator('tbody')).toHaveCSS('opacity', '0.55');
    await alert.getByRole('button', { name: 'Try again' }).press('Enter');
    await expect(alert).toBeHidden();
    await expect(stage.locator('tbody')).toHaveCSS('opacity', '1');
  });
});

test.describe('Order by hand', () => {
  test('a dropped row never goes back to its old place', async ({ page }) => {
    const stage = await state(page, 'sort-late');
    const grip = await box(stage.getByRole('button', { name: /^Move Fern/ }));
    await page.mouse.move(grip.x + 10, grip.y + 10);
    await page.mouse.down();
    await page.mouse.move(grip.x + 10, grip.y + 120, { steps: 6 });
    await page.evaluate(() => {
      const seen: string[] = [];
      Object.assign(window, { seen });
      new MutationObserver(() => seen.push(document.querySelector('li')!.textContent!)).observe(
        document.body,
        { childList: true, subtree: true },
      );
    });
    await page.mouse.up();
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).not.toContain(
      'Fern',
    );
    await expect(stage.getByRole('listitem').last()).toContainText('Fern');
  });
  test.describe('with a finger', () => {
    test.use(phone);
    test('the grip shows without hover and is 44 px', async ({ page }) => {
      const stage = await open(page, 'sort-list');
      const grip = stage.getByRole('button', { name: /^Move Harbor/ });
      await expect(grip).toBeVisible();
      const { width, height } = await box(grip);
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    });
  });
});
