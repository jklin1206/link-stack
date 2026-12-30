import { expect, test, type Page } from '@playwright/test';
import { sayDay } from '../src/base/dates';
import { format, formats } from '../src/components/format/format';
import { sayDayOf } from '../src/base/when';

/** One test for each limit that the builders of the six apps met. */
const state = (page: Page, name: string) => page.goto(`/test/states.html?state=${name}`);

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const message = (page: Page, text: string) => page.locator('.part-toast', { hasText: text });

test('messages: a failure stays longer than good news, and is said at once', async ({ page }) => {
  await page.clock.install();
  await state(page, 'clocks');
  await press(page, 'Fail');
  await expect(page.getByRole('alert')).toContainText('Not sent');
  await page.mouse.move(0, 0);
  await page.clock.runFor(5000);
  await expect(message(page, 'Not sent')).toBeVisible();
  await page.clock.runFor(3000);
  await expect(message(page, 'Not sent')).toHaveCount(0);
});

test('messages: one behind the front one loses no time until it is seen', async ({ page }) => {
  await page.clock.install();
  await state(page, 'clocks');
  await press(page, 'Send');
  await page.clock.runFor(1000);
  await press(page, 'Pack');
  await page.mouse.move(0, 0);
  await page.clock.runFor(4600);
  await expect(message(page, 'Order packed')).toHaveCount(0);
  await expect(message(page, 'Order sent')).toBeVisible();
  await page.clock.runFor(5000);
  await expect(message(page, 'Order sent')).toHaveCount(0);
});

test('skip link: it goes to the title, and its address names the page box', async ({ page }) => {
  await state(page, 'framed');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  const id = (await skip.getAttribute('href'))!.slice(1);
  await expect(page.locator('main')).toHaveAttribute('id', id);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: "Today's orders" })).toBeFocused();
});

test('app frame: a page inside a place takes the focus, and Back returns to the link', async ({
  page,
}) => {
  await state(page, 'pages');
  const link = page.getByRole('link', { name: 'Open order 25' });
  await link.scrollIntoViewIfNeeded();
  const scrolled = () => page.locator('main').evaluate((main) => main.scrollTop);
  await link.click();
  await expect(page.getByRole('heading', { name: 'Order 25' })).toBeFocused();
  const was = await page.evaluate(() => document.querySelector('main')!.scrollTop);
  expect(was).toBe(0);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
  expect(await scrolled()).toBeGreaterThan(100);
});

test('app frame: Back returns to the button that was pressed, not to another with the same words', async ({
  page,
}) => {
  await state(page, 'pages');
  const opens = page.getByRole('button', { name: 'Open', exact: true });
  await opens.nth(2).click();
  await expect(page.getByRole('heading', { name: 'Order 43' })).toBeFocused();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(opens.nth(2)).toBeFocused();
});

test('app frame: Back finds the pressed button in its row when the list has another order', async ({
  page,
}) => {
  await state(page, 'pages');
  const rows = page.getByRole('list', { name: 'Last seen first' }).getByRole('listitem');
  await rows.nth(2).getByRole('button', { name: 'Show' }).click();
  await expect(page.getByRole('heading', { name: 'Order 53' })).toBeFocused();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(rows.first()).toContainText('Order 53');
  await expect(rows.first().getByRole('button', { name: 'Show' })).toBeFocused();
});

test('app frame: a menu with no current place does not crash it', async ({ page }) => {
  await state(page, 'nowhere');
  await expect(page.getByRole('heading', { name: 'Order not found' })).toBeVisible();
});

test('problem screen: inside a frame there is still one main', async ({ page }) => {
  await state(page, 'nowhere');
  await expect(page.locator('.part-problem-screen')).toBeVisible();
  await expect(page.locator('main')).toHaveCount(1);
});

test("app frame: an aside of the page keeps the page's look", async ({ page }) => {
  await state(page, 'nowhere');
  const notes = page.getByRole('complementary', { name: 'Notes' });
  await expect(notes).toHaveCSS('border-left-width', '0px');
  await expect(notes).toHaveCSS('padding-left', '0px');
});

test('table: with widths, the columns stay where they are when the rows change', async ({
  page,
}) => {
  await state(page, 'widths');
  const places = () =>
    page
      .locator('.part-table th')
      .evaluateAll((heads) => heads.map((head) => head.getBoundingClientRect().left));
  const before = await places();
  await press(page, 'Next page');
  await expect(page.getByRole('cell', { name: 'W'.repeat(30) })).toBeVisible();
  expect(await places()).toEqual(before);
  const scroll = page.locator('.part-table .part-scroll');
  expect(await scroll.evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(1);
  const tick = (await page.getByRole('checkbox', { name: /^Choose Seeded/ }).boundingBox())!;
  const dots = (await page.getByRole('button', { name: /^More for/ }).boundingBox())!;
  const table = (await page.locator('.part-table').boundingBox())!;
  expect(tick.x).toBeGreaterThanOrEqual(table.x);
  expect(dots.width).toBeGreaterThanOrEqual(28);
  expect(dots.x + dots.width).toBeLessThanOrEqual(table.x + table.width);
});

test('hints: they show as tooltips, not as the titles of the browser', async ({ page }) => {
  await state(page, 'hints');
  await expect(page.locator('.part-box [title], .part-panel [title]')).toHaveCount(0);
  const hints = [
    [page.getByRole('button', { name: 'Owner: Ana' }), 'Owner'],
    [page.getByRole('button', { name: 'Agree, 1' }), 'Agree'],
    [page.getByRole('button', { name: 'Move Mix, 1 of 1' }), 'Drag, or press the arrow keys'],
    [page.getByRole('button', { name: /January/ }), 'January'],
    [page.getByText('3 d', { exact: true }), 'Days in this column'],
  ] as const;
  for (const [thing, words] of hints) {
    await thing.hover();
    await expect(page.locator('.part-tooltip')).toContainText(words);
    await page.mouse.move(0, 0);
    await expect(page.locator('.part-tooltip')).toHaveCount(0);
  }
});

test('a small mark grows from 0.9, and after a key it is just there', async ({ page }) => {
  await state(page, 'copy');
  const button = page.getByRole('button', { name: 'Copy' });
  const icon = button.locator('.part-icon');
  const starts = () =>
    icon.evaluate((each) =>
      each
        .getAnimations()
        .map((animation) => (animation.effect as KeyframeEffect).getKeyframes()[0]!.transform),
    );
  await button.click();
  await expect(button).toHaveAttribute('data-result', /./);
  expect(await starts()).toEqual(['scale(0.9)']);
  await expect(button).not.toHaveAttribute('data-result', /./);
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('data-result', /./);
  expect(await starts()).toEqual([]);
});

/** How far the headings stand below the top of the page's box, once it has scrolled. */
const headsFromTop = (page: Page, sticky: string) =>
  page.evaluate((selector) => {
    const main = document.querySelector('main')!;
    main.scrollTop = 400;
    const heads = document.querySelector(selector)!;
    return heads.getBoundingClientRect().top - main.getBoundingClientRect().top;
  }, sticky);

test('table: stuck heads reach the top of the page, with one line under them', async ({ page }) => {
  await state(page, 'stuck');
  await expect(page.locator('.part-table')).toBeVisible();
  expect(await headsFromTop(page, '.part-table th')).toBeCloseTo(0, 0);
  await expect(page.locator('.part-table tbody td').first()).toHaveCSS('border-top-width', '0px');
});

test('table: narrow stuck heads keep the corners, with one line and no line per head', async ({
  page,
}) => {
  await state(page, 'stuck&narrow');
  const heads = page.locator('.part-table thead');
  await expect(heads).toBeVisible();
  await expect(heads).toHaveCSS('border-top-left-radius', '24px');
  await expect(heads.locator('th').first()).toHaveCSS('box-shadow', 'none');
  await expect(page.locator('.part-table tbody tr').first()).toHaveCSS('border-top-width', '0px');
  expect(await headsFromTop(page, '.part-table thead')).toBeCloseTo(0, 0);
});

test('table: in narrow rows the sort arrow of a number column stands after its word', async ({
  page,
}) => {
  await state(page, 'stuck&narrow');
  const button = page.getByRole('button', { name: 'Count' });
  await button.click();
  await expect(button).toHaveCSS('flex-direction', 'row');
});

test('loading: no shape shows before 300 ms', async ({ page }) => {
  await state(page, 'loading');
  await expect(page.locator('.part-table .part-ghost').first()).toBeAttached();
  for (const shape of ['.part-table .part-ghost', '.part-skeleton']) {
    const delay = await page
      .locator(shape)
      .first()
      .evaluate((each) => each.getAnimations()[0]?.effect?.getTiming().delay);
    expect(delay).toBe(300);
  }
});

test('forms: the browser never blocks a send without a word', async ({ page }) => {
  await state(page, 'amounts');
  await press(page, 'Save deal');
  await expect(page.locator('output')).toHaveText('1');
  await press(page, 'Refund');
  await press(page, 'Refund now');
  await expect(page.locator('output')).toHaveText('2');
});

test('number field: without its step buttons the figure has the inset of other fields', async ({
  page,
}) => {
  await state(page, 'amounts');
  const box = page.locator('.part-number').nth(1).locator('.part-input');
  await expect(box.getByRole('button')).toHaveCount(0);
  await expect(box).toHaveCSS('padding-right', '12px');
  await expect(page.locator('.part-number .part-input').first()).toHaveCSS('padding-right', '4px');
});

test('dates: a line never ends between a month and its day', () => {
  const together = 'Jan\u00a014';
  expect(sayDay('2027-01-14', {}, '2027-01-01')).toBe(together);
  expect(sayDayOf('2027-01-14', '2027-03-01')).toContain(together);
  expect(format.date('2027-01-14', '2027-03-01')).toBe(together);
  expect(formats({ locale: 'en-GB' }).date('2027-01-14', '2027-03-01')).toBe('14\u00a0Jan');
});

test('bars: they fade out, and after a key they are gone at once', async ({ page }) => {
  await state(page, 'bars');
  const bulk = page.locator('.part-bulk:not(.part-save-bar)');
  await press(page, 'Choose none');
  await expect(bulk).toHaveAttribute('data-leaving', '', { timeout: 100 });
  await expect(bulk).toContainText('2 chosen', { timeout: 100 });
  await expect(bulk).toHaveCount(0);
  await page.getByRole('button', { name: 'Discard' }).press('Enter');
  await expect(page.locator('.part-save-bar')).toHaveCount(0, { timeout: 100 });
});

const pressable = [
  ['side-menu', '.part-side-menu a:not([aria-current])'],
  ['notifications', '.part-bell'],
  ['copy-button', '.part-copy-button'],
  ['ranked-list', '.part-ranked li > button'],
  ['inline-edit', '.part-inline-edit button'],
  ['tag-picker', '.part-tags-add'],
  ['board', '.part-board .part-add'],
  ['board', '.part-board li[data-opens]'],
  ['task-list', 'button.part-task-due:not([data-empty])'],
  ['related-list', '.part-related li > button'],
] as const;

for (const [id, selector] of pressable) {
  test(`press: ${selector} answers to a press`, async ({ page }) => {
    await page.goto(`/#${id}`);
    const thing = page.locator('.stage').first().locator(selector).first();
    await thing.hover();
    const look = () =>
      thing.evaluate((each) => {
        const { backgroundColor, boxShadow } = getComputedStyle(each);
        return `${backgroundColor} ${boxShadow}`;
      });
    // After the change that hover makes has ended.
    await page.waitForTimeout(400);
    const over = await look();
    await page.mouse.down();
    await expect.poll(look).not.toBe(over);
    await page.mouse.move(0, 0);
    await page.mouse.up();
  });
}

test('saved replies: opened by the shortcut, Escape goes back to the text', async ({ page }) => {
  await page.goto('/#inbox-screen/full');
  const stage = page.locator('body');
  const text = stage.getByRole('textbox', { name: /^Reply to/ });
  const button = stage.getByRole('button', { name: /^Saved replies/ });
  const combo = page.getByRole('combobox', { name: 'Saved replies' });
  // Opened once by the button, so the library has seen a press on it.
  await button.click();
  await expect(combo).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await text.click();
  await page.keyboard.press('ControlOrMeta+;');
  await expect(combo).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(combo).toBeHidden();
  await expect(text).toBeFocused();
});

test('edge strip: a focus from a finger or the mouse does not move the row', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/#edge-strip');
  const strip = page.locator('.stage .part-strip-scroll').first();
  // A thing that sticks out on the right, pressed near its left side and held.
  const at = await strip.evaluate((row) => {
    const view = row.getBoundingClientRect();
    const cut = [...row.querySelectorAll('button, a[href]')].find((each) => {
      const box = each.getBoundingClientRect();
      return box.left < view.right - 8 && box.right > view.right;
    });
    const box = cut?.getBoundingClientRect();
    return box && { x: box.left + 4, y: box.top + box.height / 2 };
  });
  expect(at).toBeTruthy();
  const before = await strip.evaluate((row) => row.scrollLeft);
  await page.mouse.move(at!.x, at!.y);
  await page.mouse.down();
  await page.waitForTimeout(100);
  expect(await strip.evaluate((row) => row.scrollLeft)).toBe(before);
  await page.mouse.up();
});

test('inbox: inside a frame it still fills the page to its edges', async ({ page }) => {
  await page.goto('/#inbox-screen/full');
  await expect(page.locator('.part-app-grid > main')).toHaveCSS('padding', '0px');
});
