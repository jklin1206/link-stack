import { expect, test, type Locator, type Page } from '@playwright/test';

/** How the parts move and answer. Motion is on here, unless a test turns it off. */
const open = async (page: Page, id: string, nth = 0) => {
  await page.goto(`/#${id}`);
  const stage = page.locator('.stage').nth(nth);
  await stage.scrollIntoViewIfNeeded();
  return stage;
};
const topOf = async (row: Locator) => (await row.boundingBox())!.y;
const glides = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(({ id, playState }) => id === 'part-glide' && playState === 'running').length,
  );
const calm = { contextOptions: { reducedMotion: 'reduce' as const } };

const first = (stage: Locator) => stage.locator('tbody tr').first();
const names = (stage: Locator) => stage.locator('tbody tr').allInnerTexts();

const rows = (stage: Locator) => stage.locator('li strong');
const grab = async (page: Page, stage: Locator) => {
  const box = (await stage.getByRole('button', { name: /Move Harbor/ }).boundingBox())!;
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  return at;
};

test.describe('Buttons', () => {
  test('a button that is off says why, to the keyboard and a press', async ({ page }) => {
    const stage = await open(page, 'button', 4);
    const send = stage.getByRole('button', { name: 'Send order' });
    await expect(send).toHaveAttribute('aria-disabled', 'true');
    await expect(send).toHaveAccessibleDescription('Choose a supplier first');
    await page.keyboard.press('Tab');
    await send.focus();
    await expect(page.locator('.part-tooltip')).toHaveText('Choose a supplier first');
    await page.keyboard.press('Escape');
    await expect(page.locator('.part-tooltip')).toBeHidden();
    await send.click({ force: true });
    await expect(page.locator('.part-tooltip')).toHaveText('Choose a supplier first');
  });
});

test.describe('Table', () => {
  test('sorting glides, a second sort starts at once, and a missing value stays last', async ({
    page,
  }) => {
    const stage = await open(page, 'table', 2);
    const price = stage.getByRole('button', { name: 'Price' });
    await price.click();
    expect(await glides(page)).toBeGreaterThan(0);
    await price.click();
    expect(await glides(page)).toBeGreaterThan(0);
    await expect(stage.locator('tbody tr').last()).toContainText('No value');
    await expect.poll(() => glides(page)).toBe(0);
    await price.click();
    await stage.getByRole('button', { name: 'Part', exact: true }).click();
    await expect(first(stage)).toContainText('Coolant');
  });
  test('the head stays in view, on a phone too', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const stage = await open(page, 'table', 2);
    const box = stage.locator('.part-scroll');
    const head = stage.locator('thead');
    const top = await topOf(head);
    await expect(box).not.toHaveAttribute('data-down', '');
    await box.evaluate((each) => each.scrollTo(0, 90));
    await expect(box).toHaveAttribute('data-down', '');
    expect(await topOf(head)).toBeCloseTo(top, 0);
  });
  test('a press on a row opens it, but not when text is chosen', async ({ page }) => {
    const stage = await open(page, 'table', 1);
    const cell = first(stage).getByText('Harbor');
    const { x, y, width, height } = (await cell.boundingBox())!;
    await page.mouse.move(x + 1, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + Math.min(width, 60), y + height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(stage.getByText('opens on its own page')).toBeHidden();
    await page.evaluate(() => getSelection()?.removeAllRanges());
    await cell.click();
    await expect(stage.getByText('Order 4021 opens')).toBeVisible();
  });
  test.describe('with reduced motion', () => {
    test.use(calm);
    test('sorting is instant', async ({ page }) => {
      const stage = await open(page, 'table', 2);
      const before = await names(stage);
      await stage.getByRole('button', { name: 'Part', exact: true }).click();
      expect(await glides(page)).toBe(0);
      expect(await names(stage)).not.toEqual(before);
    });
  });
});

test.describe('Order by hand', () => {
  test('the row stays under the hand, and the others make room', async ({ page }) => {
    const stage = await open(page, 'sort-list');
    const row = stage.locator('li', { hasText: 'Harbor' });
    const start = await topOf(row);
    const { x, y } = await grab(page, stage);
    for (const by of [30, 75, 110]) {
      await page.mouse.move(x, y + by);
      expect(await topOf(row)).toBeCloseTo(start + by, 0);
    }
    await page.mouse.up();
    await expect(rows(stage)).toHaveText([
      'Kestrel Supply',
      'Hallam Industrial',
      'Harbor Tooling',
      'Pike & Sons',
    ]);
    await expect(row.getByRole('button')).toBeFocused();
  });
  test('Escape puts the row back', async ({ page }) => {
    const stage = await open(page, 'sort-list');
    const { x, y } = await grab(page, stage);
    await page.mouse.move(x, y + 110, { steps: 3 });
    await expect(rows(stage).first()).toHaveText('Kestrel Supply');
    await page.keyboard.press('Escape');
    await expect(rows(stage).first()).toHaveText('Harbor Tooling');
    await page.mouse.up();
    await expect(rows(stage).first()).toHaveText('Harbor Tooling');
  });
  test('the keyboard moves it at once', async ({ page }) => {
    const stage = await open(page, 'sort-list');
    await stage.getByRole('button', { name: /Move Harbor/ }).focus();
    await page.keyboard.press('ArrowDown');
    expect(await glides(page)).toBe(0);
    await expect(rows(stage).nth(1)).toHaveText('Harbor Tooling');
  });
});

test.describe('Messages', () => {
  test('the same one counts, they stack, and the focus spreads them out', async ({ page }) => {
    const stage = await open(page, 'toast');
    const toasts = page.locator('.part-toast');
    for (let time = 0; time < 3; time += 1)
      await stage.getByRole('button', { name: 'Fail' }).click();
    await expect(toasts).toHaveCount(1);
    await expect(toasts).toContainText('×3');
    await stage.getByRole('button', { name: 'Send order' }).click();
    await expect(toasts).toHaveCount(2);
    const gap = async () => (await topOf(toasts.nth(0))) - (await topOf(toasts.nth(1)));
    await expect.poll(gap).toBeLessThan(20);
    await toasts.first().hover();
    await expect.poll(gap).toBeGreaterThan(48);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(toasts).toHaveCount(1);
    await expect(stage.getByRole('button', { name: 'Send order' })).toBeEnabled();
  });
  test('work ends in the same message', async ({ page }) => {
    const stage = await open(page, 'toast');
    await stage.getByRole('button', { name: 'Send all' }).click();
    const toast = page.locator('.part-toast');
    await expect(toast).toContainText('Sending 12 orders');
    await expect(toast).toContainText('12 orders sent');
    await expect(toast).toHaveCount(1);
  });
});

test.describe('Agent', () => {
  test('Stop stands beside Send, Escape stops, and the focus stays in the text', async ({
    page,
  }) => {
    const stage = await open(page, 'chat-screen');
    const box = stage.getByPlaceholder('Ask or give a job');
    await box.fill('What next?');
    await box.press('Enter');
    await expect(stage.getByRole('button', { name: 'Stop' })).toBeVisible();
    await expect(stage.getByText('Two orders are late. The coolant')).toBeVisible();
    await box.press('Escape');
    await expect(stage.getByRole('button', { name: 'Stop' })).toBeHidden();
    await expect(box).toBeFocused();
    await expect(stage.getByText('Two orders are late. The coolant')).toBeVisible();
  });
});

test.describe('Dates', () => {
  for (const [typed, said] of [
    ['next fri', /^Friday, /],
    ['dec 24', /Dec\s24/],
    ['the 3rd', /\s3(,|$)/],
    ['end of month', /(28|29|30|31)/],
  ] as const) {
    test(`understands "${typed}"`, async ({ page }) => {
      const stage = await open(page, 'date-field', 1);
      await stage.getByRole('button').first().click();
      const typing = page.getByPlaceholder(/Type a date/);
      await typing.fill(typed);
      await expect(page.locator('.part-date-popup').getByRole('status')).toHaveText(said);
      await typing.press('Enter');
      await expect(typing).toBeHidden();
      await expect(stage.getByRole('button').first()).toBeFocused();
    });
  }
  test('says so when it does not understand', async ({ page }) => {
    const stage = await open(page, 'date-field', 1);
    await stage.getByRole('button').first().click();
    const typing = page.getByPlaceholder(/Type a date/);
    await typing.fill('banana');
    await typing.press('Enter');
    await expect(typing).toBeVisible();
    await expect(typing).toHaveValue('banana');
  });
  test('a range shows its days before the second press', async ({ page }) => {
    const stage = await open(page, 'date-range');
    await stage.getByRole('button').first().click();
    const day = (name: RegExp) => page.getByRole('gridcell').getByRole('button', { name });
    await day(/January 6/).click();
    await day(/January 20/).hover();
    await expect(page.getByText('Jan 6 – 20 · 15 days')).toBeVisible();
  });
});

test.describe('Charts', () => {
  test('a new range moves the line, and can change on the way', async ({ page }) => {
    const stage = await open(page, 'line-chart', 1);
    const line = stage.locator('svg path').first();
    const now = () => line.getAttribute('d');
    const start = await now();
    await stage.getByText('90 days').click();
    await page.waitForTimeout(90);
    const middle = await now();
    await stage.getByText('30 days').click();
    expect(middle).not.toBe(start);
    await expect.poll(now).toBe(start);
  });
  test.describe('with reduced motion', () => {
    test.use(calm);
    test('it is there at once', async ({ page }) => {
      const stage = await open(page, 'line-chart', 1);
      const line = stage.locator('svg path').first();
      await stage.getByText('90 days').click();
      const at = await line.getAttribute('d');
      await page.waitForTimeout(150);
      expect(await line.getAttribute('d')).toBe(at);
    });
  });
});

test.describe('Panels and paths', () => {
  test('the line between panels: Escape gives up a drag, and the size stays after a reload', async ({
    page,
  }) => {
    const stage = await open(page, 'split-view');
    const line = stage.getByRole('separator');
    const { x, y, height } = (await line.boundingBox())!;
    await page.mouse.move(x + 1, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + 90, y + height / 2, { steps: 4 });
    await expect(line).not.toHaveAttribute('aria-valuenow', '45');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(line).toHaveAttribute('aria-valuenow', '45');
    await line.focus();
    await page.keyboard.press('ArrowRight');
    const size = await line.getAttribute('aria-valuenow');
    expect(size).not.toBe('45');
    await page.reload();
    await expect(page.locator('.stage').first().getByRole('separator')).toHaveAttribute(
      'aria-valuenow',
      size!,
    );
  });
  test('a long path keeps its ends, and its middle is in a menu', async ({ page }) => {
    const stage = await open(page, 'breadcrumb', 1);
    const path = stage.getByRole('navigation', { name: 'You are here' });
    await expect(path.getByRole('link', { name: 'Harbor Tooling' })).toBeVisible();
    await expect(path.getByRole('link', { name: 'Cutting tools' })).toBeHidden();
    const more = path.getByRole('button', { name: /^Show \d levels?$/ });
    await more.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Cutting tools' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
  });
});

test.describe('Under a finger', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  test('a press says why a button is off', async ({ page }) => {
    const stage = await open(page, 'button', 4);
    await stage.getByRole('button', { name: 'Send order' }).tap({ force: true });
    await expect(page.locator('.part-tooltip')).toHaveText('Choose a supplier first');
  });
  test('a row still opens, and targets are 44 px', async ({ page }) => {
    const stage = await open(page, 'table', 1);
    await stage.getByText('Northline').or(stage.getByText('Gloves')).first().tap();
    await expect(stage.getByText('Order 4022 opens')).toBeVisible();
    const path = await open(page, 'breadcrumb', 1);
    const link = (await path.getByRole('link').first().boundingBox())!;
    expect(link.height).toBeGreaterThanOrEqual(44);
  });
});

test('high contrast brings the lines back', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  const stage = await open(page, 'text-field');
  const field = stage.locator('.part-input, input').first();
  const drawn = await field.evaluate((each) => {
    const { borderTopWidth, outlineStyle } = getComputedStyle(each);
    return borderTopWidth !== '0px' || outlineStyle !== 'none';
  });
  expect(drawn).toBe(true);
});
