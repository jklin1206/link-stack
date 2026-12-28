import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const state = (page: Page, id: string) => page.goto(`/test/states.html?state=${id}`);
const copied = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const names = (page: Page) => page.locator('[data-column="0"]').allInnerTexts();
const chosen = (page: Page) => page.locator('[role="gridcell"][aria-selected="true"]');
const middle = async (page: Page, id: string) => {
  const box = (await page.locator(id).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test.beforeEach(({ context }) => context.grantPermissions(['clipboard-read', 'clipboard-write']));

test('it draws only the rows in view, also at the end', async ({ page }) => {
  await state(page, 'grid-big');
  const grid = page.getByRole('grid', { name: 'Big' });
  await expect(grid).toHaveAttribute('aria-rowcount', '10001');
  expect(await page.getByRole('row').count()).toBeLessThan(50);
  await grid.focus();
  await grid.press('ControlOrMeta+End');
  await expect(page.getByRole('gridcell', { name: 'Cell 9999.0' })).toBeInViewport();
  await expect(grid).toHaveAttribute('aria-activedescendant', /-9999-11$/);
  expect(await page.getByRole('row').count()).toBeLessThan(50);
  await grid.press('ControlOrMeta+Home');
  await expect(page.getByRole('gridcell', { name: 'Cell 0.0' })).toBeInViewport();
});

test('one column sorts, Shift adds the next, and what is empty stays last', async ({ page }) => {
  await state(page, 'grid-odd');
  const head = (name: string) => page.getByRole('columnheader', { name });
  const press = (name: string, shift = false) =>
    head(name)
      .getByRole('button', { name, exact: false })
      .first()
      .click(shift ? { modifiers: ['Shift'] } : {});
  await press('Name');
  await expect(head('Name')).toHaveAttribute('aria-sort', 'ascending');
  await expect.poll(() => names(page)).toEqual(['apple', 'Pear 9', 'pear 10', '—\nNo value']);
  await press('Name');
  await expect.poll(() => names(page)).toEqual(['pear 10', 'Pear 9', 'apple', '—\nNo value']);
  await press('Name');
  await expect(head('Name')).not.toHaveAttribute('aria-sort');
  await press('Size');
  await press('Name', true);
  await expect(head('Name').getByLabel('Level 2')).toBeVisible();
  await expect.poll(() => names(page)).toEqual(['apple', 'pear 10', '—\nNo value', 'Pear 9']);
});

test('cells are chosen by hand and by keyboard, and copy goes into a spreadsheet', async ({
  page,
}) => {
  await state(page, 'grid-odd');
  const from = await middle(page, '[data-row="0"][data-column="1"]');
  const to = await middle(page, '[data-row="3"][data-column="2"]');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await expect(chosen(page)).toHaveCount(8);
  await page.getByRole('button', { name: 'Copy 8 cells' }).click();
  await expect(page.getByRole('button', { name: 'Copied 8 cells' })).toBeVisible();
  expect(await copied(page)).toBe('2\t"one\ttab"\n\t"a ""quote"""\n2\t=1+1\n-1\t"two\nlines"');

  const grid = page.getByRole('grid');
  await page.locator('[data-row="0"][data-column="1"]').click();
  await expect(grid).toBeFocused();
  await grid.press('Shift+ArrowDown');
  await grid.press('Shift+ArrowLeft');
  await expect(chosen(page)).toHaveCount(4);
  await grid.press('ControlOrMeta+c');
  await expect(page.getByRole('button', { name: 'Copied 4 cells' })).toBeVisible();
  expect(await copied(page)).toBe('pear 10\t2\nPear 9\t');
  await grid.press('Escape');
  await expect(chosen(page)).toHaveCount(1);
  await grid.press('ControlOrMeta+a');
  await expect(chosen(page)).toHaveCount(12);
});

test('new rows and a new order end the choice', async ({ page }) => {
  await state(page, 'grid-odd');
  await page.locator('[data-row="1"][data-column="1"]').click();
  await expect(chosen(page)).toHaveCount(1);
  await page.evaluate(() => dispatchEvent(new Event('add')));
  await expect(page.getByText('5 rows')).toBeVisible();
  await expect(chosen(page)).toHaveCount(0);
});

test('rows that change under the hand never end up in the choice', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  for (const order of ['add', 'clear']) {
    await state(page, 'grid-odd');
    const from = await middle(page, '[data-row="0"][data-column="1"]');
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 10, from.y + 60, { steps: 4 });
    await expect(chosen(page)).not.toHaveCount(0);
    await page.evaluate((name) => dispatchEvent(new Event(name)), order);
    await expect(chosen(page)).toHaveCount(0);
    await page.mouse.move(from.x, from.y + 100, { steps: 4 });
    await page.mouse.up();
    await expect(chosen(page)).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('Enter and a press on the name open the row', async ({ page }) => {
  await state(page, 'grid-odd');
  await page.getByRole('button', { name: 'Pear 9' }).click();
  await expect(page.locator('output')).toHaveText('2');
  await page.locator('[data-row="3"][data-column="2"]').click();
  await page.keyboard.press('Enter');
  await expect(page.locator('output')).toHaveText('4');
});

test('a column gets its width by hand, by keyboard and from its menu', async ({ page }) => {
  await state(page, 'grid-kept');
  const head = page.getByRole('columnheader', { name: 'Column b' });
  const width = async () => Math.round((await head.boundingBox())!.width);
  expect(await width()).toBe(200);
  const box = (await head.boundingBox())!;
  await page.mouse.move(box.x + box.width, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 60, box.y + 20, { steps: 5 });
  await page.mouse.up();
  await expect.poll(width).toBe(260);
  await expect(head).not.toHaveAttribute('aria-sort');
  await head.getByRole('button').first().focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect.poll(width).toBe(244);
  await head.getByRole('button', { name: 'Options for Column b' }).click();
  await page.getByRole('menuitem', { name: 'Fit to its words' }).click();
  await expect.poll(width).toBeLessThan(180);
  const words = head.locator('.part-heading > span');
  expect(await words.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('a column kept in view stays there, and the app gets the layout', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await state(page, 'grid-kept');
  const grid = page.getByRole('grid');
  await expect(page.getByRole('columnheader').nth(1)).toHaveText(/Column c/);
  await grid.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  await expect(page.getByRole('gridcell', { name: 'c0', exact: true })).toBeInViewport();
  const row = (await page.getByRole('row').nth(1).boundingBox())!;
  const head = (await page.getByRole('row').first().boundingBox())!;
  expect(row).toMatchObject({ x: head.x, width: head.width });
  await grid.evaluate((el) => {
    el.scrollLeft = 0;
  });
  await page.getByRole('button', { name: 'Options for Column c' }).click();
  await page.getByRole('menuitem', { name: 'Keep in view' }).click();
  await expect(page.locator('output')).toHaveText('{"widths":{"b":200},"pinned":[]}');
  await expect(page.getByRole('columnheader').nth(1)).toHaveText(/Column b/);
});

test('the arrows never hide the cell behind a kept column or the headings', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await state(page, 'grid-kept');
  const grid = page.getByRole('grid');
  await grid.focus();
  for (let at = 0; at < 7; at += 1) await grid.press('ArrowRight');
  for (let at = 0; at < 12; at += 1) await grid.press('ArrowDown');
  for (let at = 0; at < 5; at += 1) await grid.press('ArrowLeft');
  for (let at = 0; at < 9; at += 1) await grid.press('ArrowUp');
  const isOnTop = await page.locator('[data-active]').evaluate((cell) => {
    const box = cell.getBoundingClientRect();
    return [
      [box.left + 4, box.top + 4],
      [box.right - 4, box.bottom - 4],
    ].every(([x, y]) => cell.contains(document.elementFromPoint(x!, y!)));
  });
  expect(isOnTop).toBe(true);
});

test('the arrows bring each heading out from behind a kept column', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await state(page, 'grid-kept');
  await page.locator('[data-head] button').last().focus();
  for (let at = 0; at < 12; at += 1) {
    await page.keyboard.press('ArrowLeft');
    const isOnTop = await page.evaluate(() => {
      const box = document.activeElement!.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + 4, box.top + box.height / 2);
      return document.activeElement!.contains(top);
    });
    expect(isOnTop).toBe(true);
  }
});

test('the arrows bring out a button of a column that is wider than the view', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await state(page, 'grid-kept');
  const head = page.locator('[data-head]').filter({ hasText: 'Column b' }).getByRole('button');
  await head.first().focus();
  for (let at = 0; at < 24; at += 1) await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(head.last()).toBeFocused();
  await expect(head.last()).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('ArrowLeft');
  await expect(head.first()).toBeFocused();
  const isAtStart = () =>
    head.first().evaluate((button) => {
      const { left, top, height } = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(left + 4, top + height / 2));
    });
  expect(await isAtStart()).toBe(true);
});

test('pinned columns leave room for the others', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await state(page, 'grid-kept');
  for (const id of ['d', 'e', 'f']) {
    const head = page.getByRole('columnheader', { name: `Column ${id}` });
    await head.getByRole('button').first().focus();
    await head.getByRole('button', { name: /Options/ }).click();
    await page.getByRole('menuitem', { name: 'Keep in view' }).click();
  }
  await expect(page.locator('output')).toContainText('["c","d","e","f"]');
  await page.getByRole('grid').evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  const isFree = await page.getByRole('gridcell', { name: 'h0', exact: true }).evaluate((cell) => {
    const box = cell.getBoundingClientRect();
    return cell.contains(document.elementFromPoint(box.left + 10, box.top + 20));
  });
  expect(isFree).toBe(true);
});

test('a press takes the cell under it, and a drag over a pinned column brings back what it covers', async ({
  page,
}) => {
  await state(page, 'grid-big');
  const grid = page.getByRole('grid');
  await grid.evaluate((el) => {
    el.scrollTop = 36;
    el.scrollLeft = 600;
  });
  const box = (await grid.boundingBox())!;
  const at = { x: box.x + 500, y: box.y + box.height - 20 };
  const row = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)!.closest<HTMLElement>('[data-row]')!.dataset.row,
    at,
  );
  await page.mouse.click(at.x, at.y);
  await expect(page.locator('[data-active]')).toHaveAttribute('data-row', row!);
  await page.mouse.move(at.x, at.y - 200);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, at.y - 200, { steps: 6 });
  expect(await page.locator('[data-active]').getAttribute('data-column')).not.toBe('0');
  await expect.poll(() => grid.evaluate((el) => el.scrollLeft)).toBe(0);
  await page.mouse.up();
});

test('when it is narrow each row has two lines, and a press shows all values', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/#data-grid');
  const stage = page.locator('.stage').first();
  await expect(stage.getByRole('grid')).toHaveCount(0);
  await stage.getByRole('button', { name: /T-10003/ }).click();
  const all = page.getByRole('dialog', { name: 'T-10003' });
  await expect(all).toContainText('27 Harbor Road');
  await expect(all).toContainText('58%');
  await page.keyboard.press('Escape');
  await expect(all).toBeHidden();
  await stage.getByRole('button', { name: 'Sort' }).click();
  await page.getByRole('menuitem', { name: 'Height in m' }).click();
  await expect(stage.getByRole('button', { name: 'Height in m, smallest first' })).toBeVisible();
  await expect(stage.locator('[data-item="0"]')).toContainText('2.0');
});

test('a row without a name shows a dash when it is narrow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await state(page, 'grid-odd');
  await expect(page.locator('[data-item="2"] strong')).toHaveText('—');
});

test('no rows, first rows on their way, and old rows with a problem', async ({ page }) => {
  await state(page, 'grid-empty');
  await expect(page.getByText('Nothing here yet.')).toBeVisible();
  await state(page, 'grid-loading');
  await expect(page.getByRole('status', { name: 'Loading' })).toBeVisible();
  await state(page, 'grid-problem');
  await expect(page.getByRole('alert')).toContainText('These are from this morning.');
  await expect(page.getByRole('gridcell', { name: 'apple' })).toBeVisible();
});
