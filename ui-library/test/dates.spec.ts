import { expect, test, type Locator, type Page } from '@playwright/test';
import { sayDay, sayDays } from '../src/base/dates';

const open = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  const stage = page.locator('.stage').first();
  await stage.scrollIntoViewIfNeeded();
  return stage;
};
/** The part alone, as wide as the window. */
const full = async (page: Page, id: string) => {
  await page.goto(`/#${id}/full`);
  return page.locator('.full');
};
const box = async (locator: Locator) => (await locator.boundingBox())!;
/** The day of the calendar examples, at ten past eleven. */
const clock = (page: Page) => page.clock.setFixedTime(new Date(2027, 0, 14, 11, 10));

test.describe('Writing dates', () => {
  test('the year shows only when it is not this year', () => {
    expect(sayDay('2027-01-05', {}, '2027-03-01')).toBe('Jan\u00a05');
    expect(sayDay('2026-01-05', {}, '2027-03-01')).toBe('Jan\u00a05, 2026');
    expect(sayDays('2027-01-05', '2027-01-09', '2027-03-01')).not.toContain('2027');
    expect(sayDays('2026-12-21', '2027-01-08', '2027-03-01')).toContain('2026');
  });
  test('a range can only break after the dash, never inside a date', () => {
    expect(sayDays('2027-01-05', '2027-01-09', '2027-01-01')).not.toContain(' ');
    const long = sayDays('2026-12-21', '2027-01-08', '2027-03-01');
    expect(long.split(' ')).toHaveLength(2);
    expect(long.split(' ')[0]).toMatch(/–$/);
  });
  test('a part takes today from outside', async ({ page }) => {
    const stage = await open(page, 'date-field');
    await expect(stage.getByRole('button', { name: /Deliver on/ })).toHaveText('Thu, Jan 21');
  });
});

test.describe('Typing a date', () => {
  test('a problem waits for the typing to stop, and goes when it is right', async ({ page }) => {
    const stage = await open(page, 'date-field');
    await stage.getByRole('button', { name: /Deliver on/ }).click();
    const typed = page.getByRole('textbox', { name: 'Deliver on, typed' });
    const status = page.locator('.part-date-popup [role="status"]');
    await typed.pressSequentially('nex', { delay: 60 });
    expect(await status.textContent()).toBe('');
    await expect(status).toContainText('Try');
    await typed.pressSequentially('t fri');
    expect(await status.textContent()).toContain('Friday');
  });
});

test.describe('Days under a finger', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  test('a day is 44 px, and says what it holds', async ({ page }) => {
    const stage = await open(page, 'calendar');
    const day = stage.getByRole('button', { name: 'Tuesday, January 19, marked' });
    expect((await box(day)).width).toBeGreaterThanOrEqual(44);
    expect((await box(day)).height).toBeGreaterThanOrEqual(44);
    const strip = await open(page, 'week-strip');
    await expect(strip.getByRole('radio', { name: 'Thursday, January 14, free' })).toBeVisible();
    await expect(strip.getByRole('radio', { name: 'Sunday, January 17, closed' })).toBeVisible();
  });

  test('a day calendar shows one person, the current time and every day of the week', async ({
    page,
  }) => {
    const stage = await open(page, 'day-calendar');
    await expect(stage.locator('.part-col:visible')).toHaveCount(1);
    const grid = await box(stage.locator('.part-grid-scroll'));
    const now = await box(stage.locator('.part-col[data-shown] .part-now'));
    expect(now.y).toBeGreaterThan(grid.y);
    expect(now.y).toBeLessThan(grid.y + grid.height);
    await stage.getByRole('radio', { name: 'Week' }).check();
    const days = stage.locator('.part-picks[data-view="days"] button');
    for (const day of await days.all()) {
      const { x, width, height } = await box(day);
      expect(x + width).toBeLessThanOrEqual(390);
      expect(height).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe('Lists of times', () => {
  test('hours outside work are folded behind one entry, and taken says why', async ({ page }) => {
    const stage = await open(page, 'time-field');
    await stage.getByRole('combobox').click();
    const lunch = page.getByRole('option', { name: /12:00 PM Dock crew at lunch/ });
    await expect(lunch).toHaveAttribute('aria-disabled', 'true');
    const all = await open(page, 'schedule');
    await all.getByRole('combobox', { name: 'Time' }).click();
    await expect(page.getByRole('option', { name: /^3:00 AM/ })).toHaveCount(0);
    await page.getByRole('option', { name: 'Other times' }).click();
    await page.getByRole('option', { name: '3:00 AM Outside working hours' }).click();
    await expect(all.getByRole('combobox', { name: 'Time' })).toHaveText('3:00 AM');
  });
  test('the keyboard opens the folded times too', async ({ page }) => {
    const stage = await open(page, 'schedule');
    await stage.getByRole('combobox', { name: 'Time' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('option', { name: '8:00 AM' })).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('option', { name: /^3:00 AM/ })).toBeVisible();
  });
  test('slot picker: a time outside working hours is one press away', async ({ page }) => {
    const stage = await open(page, 'slot-picker');
    await expect(stage.getByRole('button', { name: /6:00 PM/ })).toHaveCount(0);
    await stage.getByRole('button', { name: 'Show 1 time outside working hours' }).click();
    await expect(stage.getByRole('button', { name: '6:00 PM Outside hours' })).toBeVisible();
  });
});

test.describe('Day calendar', () => {
  test('columns do not overlap, also at 700 px', async ({ page }) => {
    for (const width of [1440, 700]) {
      await page.setViewportSize({ width, height: 900 });
      const stage = await full(page, 'day-calendar');
      await expect(stage.locator('.part-col').first()).toBeVisible();
      const boxes = await Promise.all((await stage.locator('.part-col').all()).map(box));
      for (let at = 1; at < boxes.length; at++) {
        expect(boxes[at]!.x).toBeGreaterThanOrEqual(boxes[at - 1]!.x + boxes[at - 1]!.width - 0.5);
      }
    }
  });
  test('a short block that shares its time shows time and title in one line', async ({ page }) => {
    const stage = await full(page, 'day-calendar');
    const walkIn = stage.getByRole('button', { name: /^Walk-in/ });
    await expect(walkIn.locator('[data-time]')).toBeVisible();
    await expect(walkIn.locator('[data-time]')).toHaveText('11:30');
    expect((await box(walkIn.locator('[data-time]'))).y).toBeLessThan(
      (await box(walkIn)).y + (await box(walkIn)).height - 8,
    );
    await expect(
      stage.getByRole('button', { name: /^Priya.*15 min preparation, 15 min clean-up/ }),
    ).toBeVisible();
    await expect(stage.locator('.part-around')).toHaveCount(2);
  });
  test('an empty time says on hover and focus that it can be pressed', async ({ page }) => {
    const stage = await full(page, 'day-calendar');
    const column = stage.getByRole('group', { name: /^Ana/ });
    await column.scrollIntoViewIfNeeded();
    const grid = await box(stage.locator('.part-grid-scroll'));
    const { x } = await box(column);
    await page.mouse.move(x + 40, grid.y + grid.height - 40);
    await expect(column.getByText(/^Add at \d/)).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(column.getByText(/^Add at/)).toHaveCount(0);
    await stage.getByRole('button', { name: 'Next day' }).focus();
    await page.keyboard.press('Tab');
    await column.focus();
    await expect(column.getByText(/^Add at \d/)).toBeVisible();
  });
  test('a dropped block is at once at its new time, and Escape puts a drag back', async ({
    page,
  }) => {
    const stage = await full(page, 'day-calendar');
    const visit = stage.getByRole('button', { name: /^George Hall/ });
    await visit.scrollIntoViewIfNeeded();
    const was = await box(visit);
    const grab = { x: was.x + was.width / 2, y: was.y + 8 };
    await page.mouse.move(grab.x, grab.y);
    await page.mouse.down();
    await page.mouse.move(grab.x, grab.y + 64, { steps: 4 });
    await expect(stage.locator('[data-ghost] [data-time]')).toContainText('3:00');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(visit).toHaveAttribute('aria-label', /2:00 – 2:45 PM/);
    await page.mouse.move(grab.x, grab.y);
    await page.mouse.down();
    await page.mouse.move(grab.x, grab.y + 64, { steps: 4 });
    await page.mouse.up();
    expect(await visit.getAttribute('aria-label')).toContain('3:00 – 3:45 PM');
  });
  test('another day comes in from its side in under 200 ms', async ({ page }) => {
    await clock(page);
    const stage = await full(page, 'day-calendar');
    await stage.getByRole('button', { name: 'Next day' }).click();
    const moves = await stage
      .locator('.part-col')
      .first()
      .evaluate((column) =>
        column.getAnimations().map((each) => ({
          ms: Number(each.effect!.getTiming().duration),
          from: String((each.effect as KeyframeEffect).getKeyframes()[0]!.translate),
        })),
      );
    expect(moves).toHaveLength(1);
    expect(moves[0]!.ms).toBeLessThan(200);
    expect(moves[0]!.from).toBe('16px');
  });
});

test.describe('Month view', () => {
  test('the height stays when the month turns, and a day says what it holds', async ({ page }) => {
    const stage = await open(page, 'month-view');
    const month = stage.getByRole('region', { name: 'Month' });
    await expect(month).toContainText('Thursday, January 14, 4 entries');
    const { height } = await box(month);
    for (let turn = 0; turn < 2; turn++) {
      await stage.getByRole('button', { name: 'Next month' }).click();
      expect((await box(month)).height).toBeCloseTo(height, 0);
    }
  });
});
