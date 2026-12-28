import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const state = (page: Page, id: string) => page.goto(`/test/states.html?state=${id}`);
const task = (page: Page, name: string) =>
  page.getByRole('button', { name: new RegExp(`^${name}`) });
const log = (page: Page) => page.locator('output');
/** The app changes something, and the page shows it. */
const send = (page: Page, name: string) =>
  page.evaluate(
    (order) =>
      new Promise((resolve) => {
        dispatchEvent(new Event(order));
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
    name,
  );
/** Two weeks are 196 pixels, so a day is 14. */
const lift = async (page: Page, days: number, at = 0.5) => {
  const box = (await task(page, 'Pour').boundingBox())!;
  const x = box.x + box.width * at;
  await page.mouse.move(x, box.y + 16);
  await page.mouse.down();
  await page.mouse.move(x + days * 14, box.y + 18, { steps: 6 });
};

test('a bar moves by hand to whole days, and Undo puts it back', async ({ page }) => {
  await state(page, 'gantt-app');
  await lift(page, 2);
  await expect(page.locator('.part-landing')).toContainText('Mar 10 – 12');
  await page.mouse.up();
  await expect(log(page)).toHaveText('b:2027-03-10/2027-03-12');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(log(page)).toHaveText('b:2027-03-10/2027-03-12 b:2027-03-08/2027-03-10');
  await expect(page.getByText('Pour is back at Mar 8 – 10.')).toBeVisible();
  await expect(task(page, 'Pour')).toBeFocused();
});
test('the ends change the length, never under one day', async ({ page }) => {
  await state(page, 'gantt-app');
  await lift(page, 3, 0.97);
  await page.mouse.up();
  await expect(log(page)).toHaveText('b:2027-03-08/2027-03-13');
  await lift(page, 20, 0.02);
  await page.mouse.up();
  await expect(log(page)).toContainText('b:2027-03-13/2027-03-13');
});
test('the keyboard moves, changes the end, drops and puts back', async ({ page }) => {
  await state(page, 'gantt-app');
  await task(page, 'Dig').focus();
  await page.keyboard.press('ArrowDown');
  await expect(task(page, 'Pour')).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Space');
  await expect(log(page)).toHaveText('b:2027-03-09/2027-03-12');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(log(page)).toHaveText('b:2027-03-09/2027-03-12');
  await expect(task(page, 'Pour, Mar 9 – 12')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(log(page)).toContainText('open:b');
});
test('a start before the end of what it waits for is said in words', async ({ page }) => {
  await state(page, 'gantt-app');
  await expect(page.getByText('Starts before Dig ends')).toHaveCount(0);
  await lift(page, -4);
  await page.mouse.up();
  await expect(page.getByText('Starts before Dig ends', { exact: true })).toBeVisible();
  await expect(task(page, 'Pour, Mar 4 – 6, after Dig, Starts before Dig ends')).toBeVisible();
});
test('a press opens, a drag and a drag that Escape ended do not', async ({ page }) => {
  await state(page, 'gantt-app');
  await lift(page, 3);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(page.locator('.part-landing')).toHaveCount(0);
  await expect(log(page)).toHaveText('');
  await task(page, 'Pour').click();
  await expect(log(page)).toHaveText('open:b');
});
test('a locked task and a refused day stay', async ({ page }) => {
  await state(page, 'gantt-app');
  await task(page, 'Locked').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(log(page)).toHaveText('');
  await lift(page, 17);
  await page.mouse.up();
  await expect(page.getByRole('alert')).toContainText('The crew leaves on March 25.');
  await expect(log(page)).toHaveText('');
});
test('a move that fails goes back and says why', async ({ page }) => {
  await state(page, 'gantt-fails');
  await lift(page, 2);
  await page.mouse.up();
  await expect(task(page, 'Pour, Mar 10 – 12')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Pour stays at Mar 8 – 10. You are offline.');
  await expect(task(page, 'Pour, Mar 8 – 10')).toBeVisible();
});

for (const [order, days] of [
  ['remove', undefined],
  ['retime', 'Mar 20 – 22'],
  ['lock', 'Mar 8 – 10'],
] as const) {
  for (const by of ['hand', 'keyboard'] as const) {
    test(`the app does "${order}" to a task that the ${by} holds, and the app wins`, async ({
      page,
    }) => {
      await state(page, 'gantt-app');
      if (by === 'hand') await lift(page, 3);
      else {
        await task(page, 'Pour').focus();
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowRight');
      }
      await send(page, order);
      if (by === 'hand') await page.mouse.up();
      else await page.keyboard.press('Space');
      await expect(log(page)).toHaveText('');
      if (days) await expect(task(page, `Pour, ${days}`)).toBeVisible();
      else await expect(task(page, 'Pour')).toHaveCount(0);
    });
  }
}
test('Undo leaves a task alone that the app changed since', async ({ page }) => {
  for (const order of ['retime', 'lock', 'remove', 'close']) {
    await state(page, 'gantt-app');
    await lift(page, 2);
    await page.mouse.up();
    const undo = page.getByRole('button', { name: 'Undo' });
    await expect(undo).toBeVisible();
    await send(page, order);
    await undo.click();
    await expect(log(page)).toHaveText('b:2027-03-10/2027-03-12');
    await expect(undo).toHaveCount(0);
    await expect(page.getByRole('alert')).toContainText('changed meanwhile');
    await expect(page.locator('[data-task]:focus')).toHaveCount(1);
  }
});
test('Dismiss keeps the focus in the plan when the task is gone', async ({ page }) => {
  await state(page, 'gantt-app');
  await lift(page, 2);
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible();
  await send(page, 'remove');
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.locator('[data-task]:focus')).toHaveCount(1);
});
test('the keyboard does nothing to a bar in the hand', async ({ page }) => {
  await state(page, 'gantt-fails');
  await task(page, 'Pour').focus();
  await lift(page, 2);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('.part-landing')).toBeVisible();
  await page.mouse.up();
  await expect(page.getByRole('alert')).toContainText('Pour stays at Mar 8 – 10.');
  await expect(task(page, 'Pour, Mar 8 – 10')).toBeVisible();
  await expect(log(page)).toHaveText('b:2027-03-10/2027-03-12');
});
test('a second move that fails goes back to the first one, which worked', async ({ page }) => {
  await state(page, 'gantt-late');
  await lift(page, 2);
  await page.mouse.up();
  await expect(page.getByText('Pour is now Mar 10 – 12.')).toBeVisible();
  await lift(page, 2);
  await page.mouse.up();
  await expect(page.getByRole('alert')).toContainText('Pour stays at Mar 10 – 12.');
  await expect(task(page, 'Pour, Mar 10 – 12')).toBeVisible();
});
test('a task that the app moves during a save says nothing of old days', async ({ page }) => {
  await state(page, 'gantt-fails');
  await lift(page, 2);
  await page.mouse.up();
  await send(page, 'retime');
  await expect(page.getByRole('alert')).toContainText('Pour was not moved. You are offline.');
  await expect(task(page, 'Pour, Mar 20 – 22')).toBeVisible();
});
for (const [order, words] of [
  ['close', 'changed meanwhile'],
  ['fill', 'The crew leaves'],
] as const) {
  for (const by of ['hand', 'keyboard'] as const) {
    test(`the app does "${order}" while the ${by} holds a task, and nothing moves`, async ({
      page,
    }) => {
      await state(page, 'gantt-app');
      if (by === 'hand') await lift(page, 3);
      else {
        await task(page, 'Pour').focus();
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowRight');
      }
      await send(page, order);
      if (by === 'hand') await page.mouse.up();
      else await page.keyboard.press('Space');
      await expect(page.getByRole('alert')).toContainText(words);
      await expect(page.getByText(/^Dropped at/)).toHaveCount(0);
      await expect(log(page)).toHaveText('');
    });
  }
}
test('Enter opens a task after a drag that Escape ended', async ({ page }) => {
  await state(page, 'gantt-app');
  await lift(page, 3);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await task(page, 'Pour').press('Enter');
  await expect(log(page)).toHaveText('open:b');
});
test('a bar is as wide as its days on every scale', async ({ page }) => {
  await state(page, 'gantt-app');
  for (const [scale, day] of [
    ['Days', 36],
    ['Weeks', 14],
    ['Months', 5],
  ] as const) {
    await page.getByRole('radio', { name: scale }).click();
    const box = (await task(page, 'Locked').boundingBox())!;
    expect(box.width).toBeCloseTo(day, 0);
  }
});
test('the lines follow a bar in the hand', async ({ page }) => {
  await state(page, 'gantt-app');
  const line = page.locator('.part-links path:not(.part-today)').first();
  const before = await line.getAttribute('d');
  await lift(page, 5);
  await expect(line).not.toHaveAttribute('d', before!);
  await page.keyboard.press('Escape');
  await expect(line).toHaveAttribute('d', before!);
  await page.mouse.up();
});
test('the axis grows while a bar is held at its end', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 700 });
  await state(page, 'gantt-app');
  await page.getByRole('radio', { name: 'Days' }).click();
  const scroller = page.locator('.part-gantt .part-scroll');
  const width = await scroller.evaluate((el) => el.scrollWidth);
  const box = (await task(page, 'Pour').boundingBox())!;
  await page.mouse.move(box.x + 50, box.y + 16);
  await page.mouse.down();
  await page.mouse.move(770, box.y + 16, { steps: 8 });
  await expect.poll(() => scroller.evaluate((el) => el.scrollWidth)).toBeGreaterThan(width + 300);
  await page.keyboard.press('Escape');
  await page.mouse.up();
});
test('Dismiss gives the focus to the bar that moved', async ({ page }) => {
  await state(page, 'gantt-app');
  await lift(page, 2);
  await page.mouse.up();
  await page.getByRole('button', { name: 'Dismiss' }).press('Enter');
  await expect(task(page, 'Pour')).toBeFocused();
});
test('a new name comes through while the bar moves', async ({ page }) => {
  await state(page, 'gantt-app');
  await lift(page, 2);
  await send(page, 'rename');
  await page.mouse.up();
  await expect(log(page)).toHaveText('b:2027-03-10/2027-03-12');
  await expect(task(page, 'Pour the slab, Mar 10 – 12')).toBeVisible();
});
test('the plan empties or goes away under the hand without an error', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  for (const order of ['clear', 'hide']) {
    await state(page, 'gantt-app');
    await lift(page, 2);
    await send(page, order);
    await page.mouse.move(400, 300, { steps: 3 });
    await page.mouse.up();
    await expect(log(page)).toHaveText('');
  }
  expect(errors).toEqual([]);
});
test('the days in the middle stay when the scale changes, and Today comes back', async ({
  page,
}) => {
  await page.goto('/#gantt');
  const stage = page.locator('.stage').first();
  await stage.getByRole('radio', { name: 'Days' }).click();
  await expect(stage.getByRole('button', { name: /^Replace planks/ })).toBeInViewport();
  const scroller = stage.locator('.part-scroll');
  const isCornerFree = await stage.locator('.part-axis').evaluate((axis) => {
    const box = axis.parentElement!.parentElement!.getBoundingClientRect();
    return document.elementFromPoint(box.left + 200, box.top + 36)?.tagName === 'I';
  });
  expect(isCornerFree).toBe(true);
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth;
  });
  await stage.getByRole('button', { name: 'Today' }).click();
  await expect(stage.getByRole('button', { name: /^Strip the hull/ })).toBeInViewport();
});
test('when it is narrow the whole plan fits, and a press opens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await state(page, 'gantt-app');
  const isFitting = await page
    .locator('.part-gantt')
    .evaluate((el) => el.scrollWidth <= el.clientWidth);
  expect(isFitting).toBe(true);
  await expect(page.getByText('Mar 8 – 10, after Dig')).toBeVisible();
  await task(page, 'Pour').click();
  await expect(log(page)).toHaveText('open:b');
});
test('no tasks, and tasks with odd dates and names', async ({ page }) => {
  await state(page, 'gantt-empty');
  await expect(page.getByText('No tasks yet')).toBeVisible();
  await state(page, 'gantt-long');
  await expect(page.getByText('100%')).toBeVisible();
  await expect(page.locator('.part-links [data-early]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /200%/ })).toHaveCount(0);
});
