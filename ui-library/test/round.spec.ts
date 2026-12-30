import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { readDay } from '../src/base/readDay';

/** One test for each fault that the builders of round 2 found. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  return page.locator('.stage').first();
};
const state = (page: Page, name: string) => page.goto(`/test/states.html?state=${name}`);
const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) await page.keyboard.press(key);
};
/** Whether a finger this far from the middle of a thing still lands on it. */
const reaches = (locator: Locator, down: number, across = 0) =>
  locator.evaluate(
    (element, [x, y]) => {
      element.scrollIntoView({ block: 'center' });
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(
        box.left + box.width / 2 + x!,
        box.top + box.height / 2 + y!,
      );
      return !!hit && (element === hit || element.contains(hit));
    },
    [across, down],
  );
const overlaps = async (a: Locator, b: Locator) => {
  const [x, y] = [(await a.boundingBox())!, (await b.boundingBox())!];
  return x.x < y.x + y.width && y.x < x.x + x.width && x.y < y.y + y.height && y.y < x.y + x.height;
};
/** What the hidden words add to the size of the page. */
const added = (page: Page) =>
  page.evaluate(() => {
    const root = document.documentElement;
    const before = root.scrollHeight + root.scrollWidth;
    const off = document.head.appendChild(document.createElement('style'));
    off.textContent = '.part-hidden { display: none !important }';
    const after = root.scrollHeight + root.scrollWidth;
    off.remove();
    return before - after;
  });
const phone = { hasTouch: true, isMobile: true, viewport: { width: 390, height: 780 } };

test.describe('Values', () => {
  test('a day without a year is the last one when no later day can be chosen', () => {
    expect(readDay('mar 3', '2027-03-10', '2027-03-10')).toBe('2027-03-03');
    expect(readDay('dec 24', '2027-03-10', '2027-03-10')).toBe('2026-12-24');
    expect(readDay('12/24', '2027-03-10', '2027-03-10')).toBe('2026-12-24');
    expect(readDay('the 28', '2027-03-10', '2027-03-10')).toBe('2027-02-28');
    expect(readDay('mar 10', '2027-03-10', '2027-03-10')).toBe('2027-03-10');
    expect(readDay('mar 3', '2027-03-10')).toBe('2028-03-03');
    expect(readDay('jan 5', '2026-12-27', '2024-06-30')).toBe('2024-01-05');
    expect(readDay('dec 24', '2026-12-27', '2024-06-30')).toBe('2023-12-24');
    expect(readDay('the 31', '2026-12-27', '2024-06-30')).toBe('2024-05-31');
    expect(readDay('feb 29', '2027-03-10', '2027-03-10')).toBe('2024-02-29');
    expect(readDay('feb 30', '2027-03-10', '2027-03-10')).toBeUndefined();
  });
  test('date field: a past day can be typed when the latest day is today', async ({ page }) => {
    await state(page, 'received');
    await page.getByRole('button', { name: /Received/ }).click();
    await page.getByLabel('Received, typed').fill('mar 3');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: /Received: .*Mar 3/ })).toBeVisible();
  });
});

test.describe('Print', () => {
  test('a page without an invoice prints', async ({ page }) => {
    await open(page, 'invoice-document');
    await open(page, 'button');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('h1')).toBeVisible();
  });
});

test.describe('Focus', () => {
  test('tabs: a focus given back does not ask for the change again', async ({ page }) => {
    await state(page, 'refused-tab');
    await page.getByRole('tab', { name: 'Oven' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tab', { name: 'Oven' })).toBeFocused();
    await expect(page.locator('output')).toHaveText('1');
    // The arrows still open a tab.
    await press(page, 'ArrowLeft', 'ArrowRight');
    await expect(page.locator('output')).toHaveText('2');
  });
  test('week strip: the arrows start from the day with the focus', async ({ page }) => {
    await state(page, 'strip');
    await page.locator('[data-day="2027-02-02"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-day="2027-02-03"]')).toBeFocused();
  });
  test('week strip: the title names the month in view', async ({ page }) => {
    await state(page, 'strip');
    const title = page.locator('.part-week-strip .part-head strong');
    await expect(title).toHaveText('January');
    await page.getByRole('button', { name: 'Later days' }).click();
    await expect(title).toHaveText('February');
  });
  test('day calendar: Undo gives the focus to the block', async ({ page }) => {
    const stage = await open(page, 'day-calendar');
    const block = stage.getByRole('button', { name: /George Hall/ });
    await block.focus();
    await press(page, ' ', 'ArrowDown', ' ');
    await stage.getByRole('button', { name: 'Undo' }).focus();
    await page.keyboard.press('Enter');
    await expect(block).toBeFocused();
  });
  test('the first item of a queue can be pressed at once', async ({ page }) => {
    await state(page, 'first-item');
    await page.getByRole('button', { name: 'Load' }).click();
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.locator('output')).toHaveText('sent one');
  });
  test('pick menu: the focus goes where the app says when the trigger is gone', async ({
    page,
  }) => {
    await state(page, 'picked-away');
    await page.getByRole('button', { name: /Move to/ }).focus();
    await press(page, 'Enter');
    await expect(page.getByRole('combobox')).toBeFocused();
    await press(page, 'Enter');
    await expect(page.getByRole('button', { name: 'All benches' })).toBeFocused();
  });
  test('app frame: its title leaves the focus in an open menu', async ({ page }) => {
    await state(page, 'menu-while-going');
    await page.getByRole('button', { name: 'Go later' }).click();
    await page.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('heading', { name: 'sheds', includeHidden: true })).toBeAttached();
    await page.waitForTimeout(200);
    await expect(page.getByRole('menu')).toBeVisible();
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role=menu]'))).toBe(true);
  });
  test('board: a move from the menu never sends the focus to a button that is off', async ({
    page,
  }) => {
    // A focus on a button that is off does nothing, and the person has no place left.
    await page.addInitScript(() => {
      const real = HTMLElement.prototype.focus;
      HTMLElement.prototype.focus = function (options) {
        if (this.matches(':disabled')) document.body.dataset.lostFocus = this.outerHTML;
        real.call(this, options);
      };
    });
    await state(page, 'slow-board');
    await page.getByRole('button', { name: 'Move Cello bridge' }).first().focus();
    await press(page, 'Enter');
    await page.getByRole('menuitem', { name: 'On the bench' }).press('Enter');
    await expect(page.locator('li[data-id="1"]')).toBeFocused();
    await expect(page.locator('body')).not.toHaveAttribute('data-lost-focus');
  });
  test('bar chart: over time the keyboard starts at the newest', async ({ page }) => {
    await state(page, 'long-dates');
    const plot = page.locator('svg.part-hit').first();
    await plot.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.part-chart-tip > span').first()).toHaveText('September 30, 2027');
  });
});

test.describe('Messages and forms', () => {
  test('a message does not cover the page numbers', async ({ page }) => {
    await state(page, 'toast-pages');
    await page.getByRole('button', { name: 'Release' }).click();
    const toast = page.locator('.part-toast');
    await expect(toast).toBeVisible();
    await expect.poll(() => overlaps(toast, page.locator('.part-pagination'))).toBe(false);
  });
  test('a message does not cover the row it is about', async ({ page }) => {
    await state(page, 'toast-row');
    await page.setViewportSize({ width: 390, height: 500 });
    await page.getByRole('button', { name: 'Give Kiln 2 to Ana' }).click();
    const toast = page.locator('.part-toast');
    await expect(toast).toBeVisible();
    await expect.poll(() => overlaps(toast, page.locator('li').nth(1))).toBe(false);
  });
  test('a message does not cover the message just sent', async ({ page }) => {
    await state(page, 'toast-sent');
    await page.setViewportSize({ width: 390, height: 500 });
    await page.getByLabel('Message').fill('The ewe is eating again');
    await page.keyboard.press('Enter');
    const toast = page.locator('.part-toast');
    await expect(toast).toBeVisible();
    await expect.poll(() => overlaps(toast, page.locator('.part-sent p'))).toBe(false);
  });
  test('dialog and save bar: a failure goes when a field is changed', async ({ page }) => {
    await state(page, 'failed-forms');
    await page.getByRole('button', { name: 'Name it' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Create' }).click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await dialog.getByLabel('Name').fill('Gloves');
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.getByLabel('Vat').fill('1');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByLabel('Vat').fill('12');
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
  test('message: a file that is never taken has no Try again', async ({ page }) => {
    await state(page, 'refused-file');
    await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(1);
  });
  test('message: a long draft fades where it goes on', async ({ page }) => {
    const stage = await open(page, 'message');
    const box = stage.getByLabel('Message').first();
    await box.fill(Array.from({ length: 20 }, (_, at) => `Line ${at}`).join('\n'));
    await expect(box).toHaveClass(/part-soft-edge/);
    // Whole lines only.
    expect(
      await box.evaluate((element) => {
        const style = getComputedStyle(element);
        const inner =
          element.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        return inner % parseFloat(style.lineHeight);
      }),
    ).toBeCloseTo(0, 1);
  });
});

test.describe('On a phone', () => {
  test.use(phone);
  test('radio: a line is 44 high under a finger', async ({ page }) => {
    await state(page, 'plain-radios');
    const radio = page.locator('.part-radios label').nth(1);
    expect(await reaches(radio, -21)).toBe(true);
    expect(await reaches(radio, 21)).toBe(true);
  });
  test('working hours: a day switch is 44 high under a finger', async ({ page }) => {
    const stage = await open(page, 'hours-editor');
    const day = stage.locator('.part-switch').first();
    await day.waitFor();
    expect((await day.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
  test('number field: a step is 44 by 44 under a finger', async ({ page }) => {
    const stage = await open(page, 'number-field');
    const more = stage.getByRole('button', { name: 'More' }).first();
    expect(await reaches(more, -21)).toBe(true);
    expect(await reaches(more, 21)).toBe(true);
    expect(await reaches(more, 0, 21)).toBe(true);
  });
  test('help article: the way back is 44 high under a finger', async ({ page }) => {
    const stage = await open(page, 'help-article');
    const back = stage.locator('.part-article > nav button').first();
    expect(await reaches(back, -21)).toBe(true);
    expect(await reaches(back, 21)).toBe(true);
  });
  test('links in a table, a figure and a list are 44 high under a finger', async ({ page }) => {
    await state(page, 'touch-links');
    for (const link of await page.getByRole('link').all()) {
      expect(await reaches(link, -20), (await link.textContent()) ?? '').toBe(true);
      expect(await reaches(link, 20), (await link.textContent()) ?? '').toBe(true);
    }
  });
  test('a markdown table keeps every column in view', async ({ page }) => {
    await state(page, 'wide-markdown');
    for (const text of ['North wall', 'Runner beans', 'April', 'August', '14']) {
      await expect(page.getByRole('cell', { name: text })).toBeInViewport({ ratio: 1 });
    }
    expect(
      await page
        .getByRole('cell', { name: 'April' })
        .evaluate((cell) => getComputedStyle(cell, '::before').content),
    ).toBe('"Sown"');
  });
});

test.describe('Rows that scroll', () => {
  test('what is cut at the start after a scroll is not shown in part', async ({ page }) => {
    await state(page, 'narrow-strip');
    const strip = page.locator('.part-strip-scroll');
    await strip.evaluate((element) => (element.scrollLeft = 70));
    await expect
      .poll(() =>
        strip.evaluate((element) => {
          const view = element.getBoundingClientRect().left;
          const cut = [...element.querySelectorAll('button, a')]
            .map((each) => each.getBoundingClientRect())
            .find((box) => box.left < view && box.right > view);
          const hidden = parseFloat(
            getComputedStyle(element).getPropertyValue('--part-strip-cut') || '0',
          );
          return cut ? hidden - (cut.right - view) : 0;
        }),
      )
      .toBeGreaterThanOrEqual(0);
  });
  test('the rows of people and columns fade where more follows', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    const stage = await open(page, 'board');
    const tabs = stage.locator('.part-board-tabs').first();
    await expect(tabs).toHaveClass(/part-strip-scroll/);
    await expect(tabs).toHaveAttribute('data-after', '');
    expect(await tabs.evaluate((element) => element.scrollLeft)).toBe(0);
  });
});

test.describe('Calendar and charts', () => {
  test('chart: nothing draws outside the plot, and date labels never touch', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const id of ['bar-chart', 'line-chart']) {
      const stage = await open(page, id);
      const plot = stage.locator('svg.part-hit').first();
      await expect(plot).toHaveCSS('overflow', 'hidden');
    }
    await state(page, 'long-dates');
    await page.locator('svg.part-hit').first().waitFor();
    const gaps = await page.locator('svg.part-hit').evaluateAll((plots) =>
      plots.flatMap((plot) => {
        const boxes = [...plot.querySelectorAll('text[data-label]')].map((each) =>
          each.getBoundingClientRect(),
        );
        return boxes.slice(1).map((box, at) => box.left - boxes[at]!.right);
      }),
    );
    expect(gaps.length).toBeGreaterThan(0);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(4);
  });
});

test.describe('No empty space after the page', () => {
  const order = JSON.parse(readFileSync('src/components/order.json', 'utf8')) as unknown;
  const ids = [...JSON.stringify(order).matchAll(/"([a-z0-9-]+)"/g)].map((found) => found[1]!);
  for (const [width, height] of [
    [1200, 400],
    [390, 400],
  ] as const) {
    test(`no example page is taller than what it shows, at ${width}`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width, height });
      const found: string[] = [];
      for (const id of ids) {
        for (const address of [id, `${id}/full`]) {
          await page.goto(`/#${address}`);
          const shown = page.locator(address === id ? '.stage, main' : '.full, main').first();
          await shown.waitFor();
          const extra = await added(page);
          if (extra > 0) found.push(`${address}: ${extra}`);
        }
      }
      expect(found).toEqual([]);
    });
  }
});
