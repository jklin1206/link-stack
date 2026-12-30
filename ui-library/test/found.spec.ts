import { expect, test, type Page } from '@playwright/test';
import { readCsv } from '../src/components/import-file/readCsv';

/** One test for each bug that a tester found. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  return page.locator('.stage').first();
};

test.describe('Reading CSV', () => {
  test('a comma, a quote and a line break inside quotes stay in the cell', () => {
    const text = 'Item,Price\r\n"Bolt, M6",3.50\r\n"6"" pipe",4\r\n"two\nlines",5\r\n';
    expect(readCsv(text).lines).toEqual([
      { Item: 'Bolt, M6', Price: '3.50' },
      { Item: '6" pipe', Price: '4' },
      { Item: 'two\nlines', Price: '5' },
    ]);
  });
  test('two columns with one name both stay', () => {
    const { columns, lines } = readCsv('\uFEFFItem;Item;Item 2\nA;B;C');
    expect(new Set(columns.map(({ name }) => name)).size).toBe(3);
    expect(Object.values(lines[0] ?? {})).toEqual(['A', 'B', 'C']);
  });
  test('a file without lines, or with an open quote, says so', () => {
    expect(() => readCsv('')).toThrow('no lines');
    expect(() => readCsv('Item,Price')).toThrow('no lines');
    expect(() => readCsv('Item\n"Bolt')).toThrow('no end');
  });
});

test.describe('Nothing is lost', () => {
  test('dialog: a press outside keeps typed text, and closes an untouched one', async ({
    page,
  }) => {
    const stage = await open(page, 'dialog');
    const dialog = page.getByRole('dialog', { name: 'Name the list' });
    await stage.getByRole('button', { name: 'New list' }).click();
    await page.mouse.click(5, 300);
    await expect(dialog).toBeHidden();
    await stage.getByRole('button', { name: 'New list' }).click();
    await expect(dialog.getByLabel('Name')).toBeFocused();
    await page.keyboard.type('Gloves');
    await page.mouse.click(5, 300);
    await page.waitForTimeout(300);
    await expect(dialog.getByLabel('Name')).toHaveValue('Gloves');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
  test('dialog: Escape waits for the save, so its failure shows', async ({ page }) => {
    const stage = await open(page, 'dialog');
    await stage.getByRole('button', { name: 'New list' }).click();
    await expect(page.getByLabel('Name', { exact: true })).toBeFocused();
    await page.keyboard.type('Spring tooling');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    const dialog = page.getByRole('dialog', { name: 'Name the list' });
    await expect(dialog.getByRole('alert')).toHaveText('That name is taken.');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
  test('invite people: an email added during a send stays', async ({ page }) => {
    const stage = await open(page, 'invite-people');
    const box = stage.getByRole('textbox');
    await box.fill('a@b.co,');
    await stage.getByRole('button', { name: 'Invite 1 person' }).click();
    await box.fill('late@d.co,');
    await expect(stage.getByText('Sent to 1 person.')).toBeVisible();
    await expect(stage.getByText('late@d.co')).toBeVisible();
    await expect(stage.getByText('a@b.co')).toBeHidden();
  });
  test('tag field: every wrong value stays, and can be corrected', async ({ page }) => {
    const stage = await open(page, 'tag-field');
    const box = stage.getByRole('textbox');
    await box.fill('ok@a.co, bad1, bad2');
    await expect(stage.getByText('ok@a.co')).toBeVisible();
    await expect(box).toHaveValue('bad1, bad2');
    await expect(stage.getByRole('alert')).toContainText('bad2');
    await box.press('End');
    await page.keyboard.type('@x.com');
    await expect(box).toHaveValue('bad1, bad2@x.com');
    await page.keyboard.press('Enter');
    await expect(stage.getByText('bad2@x.com')).toBeVisible();
    await expect(box).toHaveValue('bad1');
  });
  test('review: a line says what happened, and Undo brings it back', async ({ page }) => {
    const stage = await open(page, 'review-screen');
    await stage.getByRole('button', { name: 'Reject' }).click();
    await expect(stage.getByText('Rejected: Pay Harbor Tooling $1,556')).toBeVisible();
    await stage.getByRole('button', { name: 'Undo' }).click();
    await expect(stage.getByText('1 of 3')).toBeVisible();
    await expect(stage.getByRole('button', { name: 'Pay', exact: true })).toBeVisible();
  });
  test('table screen: the actions leave out rows that a filter hides', async ({ page }) => {
    const stage = await open(page, 'table-screen');
    await expect(stage.getByText('2 chosen')).toBeVisible();
    await stage.getByRole('searchbox').fill('alder');
    await expect(stage.getByText('1 chosen')).toBeVisible();
    await stage.getByRole('button', { name: 'Ask for new prices' }).click();
    await expect(stage.getByRole('toolbar')).toBeHidden();
    await stage.getByRole('searchbox').fill('');
    await expect(stage.getByText('1 chosen')).toBeVisible();
  });
  test('toast: Undo waits for the person', async ({ page }) => {
    await page.clock.install();
    const stage = await open(page, 'toast');
    await stage.getByRole('button', { name: 'Send order' }).click();
    await expect(page.getByText('Order sent')).toBeVisible();
    await page.clock.runFor(60_000);
    await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();
  });
});

test.describe('Keyboard and names', () => {
  test('inline edit: the focus returns to the text', async ({ page }) => {
    const stage = await open(page, 'inline-edit');
    await stage.getByRole('button').click();
    await stage.getByRole('textbox').fill('Gloves');
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('button')).toBeFocused();
  });
  test('one Escape closes a drawer, also while a tooltip shows', async ({ page }) => {
    const stage = await open(page, 'drawer');
    await stage.getByRole('button').focus();
    await page.keyboard.press('Enter');
    const drawer = page.getByRole('dialog', { name: 'Order 4021' });
    await drawer.getByRole('button', { name: 'Close' }).focus();
    await expect(page.locator('.part-tooltip')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });
  test('stepper: a finished step has a name on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const stage = await open(page, 'import-screen');
    await expect(stage.getByRole('button', { name: 'File', exact: true })).toBeAttached();
  });
  test('board: a card moves by menu and by mouse, and keeps the focus', async ({ page }) => {
    const stage = await open(page, 'board');
    const column = (name: string) => stage.getByRole('region', { name });
    await stage.getByRole('button', { name: 'Move Kitchen refit' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Quoted' }).focus();
    await page.keyboard.press('Enter');
    await expect(column('Quoted').getByText('Kitchen refit')).toBeVisible();
    await expect(stage.getByRole('button', { name: 'Move Kitchen refit' })).toBeFocused();
    const card = stage.getByRole('listitem').filter({ hasText: 'Porch repair' });
    await card.scrollIntoViewIfNeeded();
    const from = (await card.boundingBox())!;
    const to = (await column('Agreed').boundingBox())!;
    await page.mouse.move(from.x + 40, from.y + 20);
    await page.mouse.down();
    await page.mouse.move(to.x + 40, to.y + 120, { steps: 8 });
    await page.mouse.up();
    await expect(column('Agreed').getByText('Porch repair')).toBeVisible();
    await expect(column('Booked').getByText('Porch repair')).toBeHidden();
  });
});

test('tabs: a key moves the line at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const stage = await open(page, 'tabs');
  await stage.getByRole('tab').first().focus();
  await page.keyboard.press('ArrowRight');
  const active = stage.locator('.part-tab[data-active]');
  await expect(active).toContainText('Files');
  const leftOf = (selector: string) =>
    stage.locator(selector).evaluate((el) => Math.round(el.getBoundingClientRect().left));
  expect(await leftOf('.part-line')).toBe(await leftOf('.part-tab[data-active]'));
});

test.describe('Layout', () => {
  test('a screen fills the window when its parent has no height', async ({ page }) => {
    for (const id of ['queue-screen', 'sign-in-screen', 'onboarding-screen', 'problem-screen']) {
      await page.goto(`/#${id}/full`);
      await page.addStyleTag({ content: '.full, .full > div { display: block; height: auto }' });
      const box = await page.locator('.full > div > *').first().boundingBox();
      expect(box?.height, id).toBe(720);
    }
  });
  test('approve many shows the whole total on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const stage = await open(page, 'approve-many');
    const spare = await stage
      .locator('.part-scroll')
      .evaluate((el) => el.clientWidth - el.scrollWidth);
    expect(spare).toBe(0);
  });
  test('high contrast gives darker quiet text', async ({ page }) => {
    const mute = () =>
      page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--part-mute'));
    await page.goto('/');
    const before = await mute();
    await page.emulateMedia({ contrast: 'more' });
    expect(await mute()).not.toBe(before);
  });
});

test.describe('Numbers', () => {
  test('bar chart: a value below zero hangs under the line', async ({ page }) => {
    await page.goto('/test/states.html?state=bar-below-zero');
    await expect(page.locator('svg.part-hit path')).toHaveCount(3);
    const [first, second] = await page
      .locator('svg.part-hit path')
      .evaluateAll((bars) =>
        bars.map((bar) => bar.getBoundingClientRect()).map(({ top, bottom }) => ({ top, bottom })),
      );
    expect(first!.top).toBeCloseTo(second!.bottom, 0);
    await expect(page.getByRole('img')).toHaveAccessibleName(/Highest: Feb, 3\. Last: Mar, −2\./);
  });
  test('number field: the app never gets a limit that nobody typed', async ({ page }) => {
    await page.goto('/test/states.html?state=number-limits');
    await page.getByRole('textbox').fill('');
    await page.getByRole('textbox').pressSequentially('25');
    await expect(page.locator('output')).toHaveText('25');
    await page.getByRole('textbox').fill('3');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox')).toHaveValue('10');
  });
  test('pagination: a page past the end shows the last one', async ({ page }) => {
    await page.goto('/test/states.html?state=page-past-end');
    await expect(page.getByText('1–10 of 10')).toBeVisible();
  });
});

test.describe('The site', () => {
  test('search forgives a slip, and shows the closest', async ({ page }) => {
    await page.goto('/');
    const box = page.getByLabel('Search the library');
    for (const [typed, name] of [
      ['datepicker', 'Date field'],
      ['calender', 'Calendar'],
      ['kanban', 'Board'],
    ] as const) {
      await box.fill(typed);
      await expect(page.getByRole('link', { name, exact: true }).last()).toBeVisible();
    }
  });
  test('full size: a link and Escape lead back', async ({ page }) => {
    await page.goto('/#queue-screen/full');
    await page.keyboard.press('Escape');
    await expect(page.locator('.item h1').first()).toHaveText('Queue screen');
    await page.goto('/#queue-screen/full');
    await page.getByRole('link', { name: 'Back to the library' }).click();
    await expect(page.locator('.item h1').first()).toHaveText('Queue screen');
  });
  test('an unknown address says so', async ({ page }) => {
    await page.goto('/#tabel');
    await expect(page.getByRole('heading', { name: 'No part is called “tabel”' })).toBeVisible();
  });
});

test('import: the steps are locked while the lines go in', async ({ page }) => {
  const stage = await open(page, 'import-file');
  await stage.locator('input[type=file]').setInputFiles({
    name: 'prices.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Item,Price\n"Bolt, M6",3.50\n'),
  });
  await stage.getByRole('button', { name: 'Check the lines' }).click();
  await expect(stage.getByRole('button', { name: 'Columns', exact: true })).toBeVisible();
  await stage.getByRole('button', { name: 'Import 1 line' }).click();
  await expect(stage.getByRole('button', { name: 'Columns', exact: true })).toHaveCount(0);
  await expect(stage.getByText('1 line is in.')).toBeVisible();
});

test('date range: opens on a day, and Escape leads back', async ({ page }) => {
  const stage = await open(page, 'date-range');
  const field = stage.getByRole('button', { name: /^Period/ });
  await field.click();
  await expect(page.locator('.part-date-popup [data-day]:focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.part-date-popup')).toHaveCount(0);
  await expect(field).toBeFocused();
});
