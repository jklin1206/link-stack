import { expect, test, type Page } from '@playwright/test';
import { ids } from './order';

const open = async (page: Page, state: string, more = '') => {
  await page.goto(`/test/states.html?state=${state}${more}`);
  return page.locator(`[data-state=${state}]`);
};
const gliding = (page: Page) =>
  page.evaluate(
    () => document.getAnimations().filter((animation) => animation.id === 'part-glide').length,
  );
const isFocused = (page: Page) =>
  page.evaluate(
    () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent,
  );
const retry = 'That did not work. Try again.';

test.describe('Queue', () => {
  test('a sent item glides to its new group and keeps the focus', async ({ page }) => {
    const part = await open(page, 'queue');
    await part.getByRole('button', { name: 'Send Nitrile gloves' }).click();
    expect(await gliding(page)).toBeGreaterThan(0);
    await expect(part.getByRole('listitem').first()).toHaveText('Your move 2');
    expect(await isFocused(page)).toBe('Undo Nitrile gloves');
    await page.keyboard.press('Enter');
    expect(await gliding(page)).toBe(0);
    await expect(part.getByRole('listitem').first()).toHaveText('Your move 3');
    expect(await isFocused(page)).toBe('Send Nitrile gloves');
  });
  test('reduced motion does not glide', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const part = await open(page, 'queue');
    await part.getByRole('button', { name: 'Send Nitrile gloves' }).click();
    await expect(part.getByText('Your move 2')).toBeVisible();
    expect(await gliding(page)).toBe(0);
  });
  test('a double click acts once', async ({ page }) => {
    const part = await open(page, 'queue');
    await part.getByRole('button', { name: 'Send Coolant, 20 L' }).dblclick();
    await expect(part.getByText('Your move 2')).toBeVisible();
    await page.waitForTimeout(100);
    await expect(part.getByText('Your move 2')).toBeVisible();
  });
  test('a double Enter acts once, and a held Enter acts on one item', async ({ page }) => {
    const part = await open(page, 'queue');
    await part.getByRole('button', { name: 'Send Nitrile gloves' }).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    await page.keyboard.press('Enter');
    await expect(part.getByText('Your move 2')).toBeVisible();

    const removing = await open(page, 'queue-removing');
    await removing.getByRole('button', { name: 'Send one' }).focus();
    await page.keyboard.down('Enter');
    await page.waitForTimeout(500);
    for (let held = 0; held < 10; held++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await expect(removing.getByText('Your move 2')).toBeVisible();
    await page.waitForTimeout(450);
    await page.keyboard.press('Enter');
    await expect(removing.getByText('Your move 1')).toBeVisible();
  });
  test('a failed action can be repeated, then the next row gets the focus', async ({ page }) => {
    const part = await open(page, 'queue-flaky');
    const send = part.getByRole('button', { name: 'Send two' });
    await send.click();
    await expect(send).toHaveAttribute('aria-busy', 'true');
    await expect(part.getByRole('alert')).toHaveText(retry);
    await send.click();
    await expect(send).toHaveCount(0);
    expect(await isFocused(page)).toBe('Send three');
    await part.getByRole('button', { name: 'one', exact: true }).click();
    await expect(part.locator('output')).toHaveText('one');
  });
  test('says when it is empty, loading or broken', async ({ page }) => {
    await expect(await open(page, 'queue-empty')).toHaveText('Nothing needs you.');
    await expect((await open(page, 'queue-loading')).getByLabel('Loading')).toBeVisible();
    const broken = await open(page, 'queue-problem');
    await expect(broken.getByRole('alert')).toHaveText('The orders did not load.');
    await expect(broken.getByRole('button', { name: 'Try again' })).toBeVisible();
  });
});

test('Enter in a message plays no motion', async ({ page }) => {
  const part = await open(page, 'message');
  await part.getByLabel('Message').fill('Hello');
  await page.keyboard.press('Enter');
  await expect(part.locator('.part-sent p')).toHaveCSS('animation-name', 'none');
});

test.describe('Run', () => {
  test('stops, continues and finishes, with the button in one place', async ({ page }) => {
    const part = await open(page, 'run');
    const button = part.getByRole('button');
    const place = await button.boundingBox();
    await button.click();
    await expect(part.getByText('Stopped')).toBeVisible();
    await page.waitForTimeout(2000);
    await expect(part.getByRole('status')).toHaveText('Step 3 of 4');
    expect((await button.boundingBox())?.x).toBe(place?.x);
    await page.keyboard.press('Enter');
    await expect(part.getByText('Finished')).toBeVisible({ timeout: 6000 });
    await expect(part.getByRole('status')).toHaveText('4 steps done');
    await expect(button).toHaveText('Run again');
  });
  test('a failed step says why', async ({ page }) => {
    const part = await open(page, 'run-failed');
    await expect(part.getByRole('listitem').nth(1)).toHaveText(/Doing b.*closed.*8:00/);
    await expect(part.getByRole('button')).toHaveText('Try again');
    const early = await open(page, 'run-early');
    await expect(early.getByRole('alert')).toHaveText('No access to the mailbox.');
    await expect((await open(page, 'run-empty')).getByRole('status')).toHaveText('Starting');
    await expect((await open(page, 'run-one')).getByRole('status')).toHaveText('1 step done');
  });
});

test.describe('Changes', () => {
  test('applies only what is chosen, and undoes it', async ({ page }) => {
    const part = await open(page, 'changes');
    await part.getByLabel('Change Supplier from Not set to Kestrel Tools').press('Space');
    await expect(part.getByRole('status')).toHaveText('2 of 3 chosen');
    await part.getByRole('button', { name: 'Apply' }).click();
    await expect(part.getByRole('status')).toHaveText('2 applied');
    await expect(part.locator('.part-new').first()).toHaveText('Not set');
    expect(await isFocused(page)).toBe('Undo');
    await page.keyboard.press('Enter');
    await expect(part.getByRole('status')).toHaveText('2 of 3 chosen');
  });
  test('nothing chosen cannot be applied, and a failure keeps the choice', async ({ page }) => {
    const part = await open(page, 'changes-flaky');
    const apply = part.getByRole('button', { name: 'Apply' });
    for (const box of await part.getByRole('checkbox').all()) await box.click();
    await expect(apply).toBeDisabled();
    await part.getByRole('checkbox').first().click();
    await apply.click();
    await expect(part.getByRole('alert')).toHaveText(retry);
    await apply.click();
    await expect(part.getByRole('status')).toHaveText('1 applied');
    await page.reload();
    await part.getByRole('button', { name: 'Dismiss' }).click();
    await expect(part.getByRole('alert')).toHaveText('The supplier is locked by Ana.');
    for (let tries = 0; tries < 2; tries++) {
      await part.getByRole('button', { name: 'Apply' }).click();
      await page.waitForTimeout(300);
    }
    await expect(part.getByRole('status')).toHaveText('2 applied');
    await expect(await open(page, 'changes-empty')).toContainText('Nothing to change.');
  });
});

test.describe('Question', () => {
  test('is answered with keys only, and can be changed', async ({ page }) => {
    const part = await open(page, 'question');
    await expect(part.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await page.keyboard.press('Tab');
    await page.keyboard.press('b');
    await expect(part.getByRole('status')).toHaveText('Hallam, $596');
    await page.keyboard.press('ArrowUp');
    await expect(part.getByRole('status')).toHaveText('Voltra, $652');
    await page.keyboard.press('Enter');
    await expect(part.locator('.part-ask')).toHaveText('It must arrive in time');
    await expect(part.getByRole('status')).toHaveText('Ordering from Voltra, $652');
    expect(await isFocused(page)).toBe('Change');
    await page.keyboard.press('Enter');
    await expect(part.getByRole('status')).toHaveText('Ordering from Voltra, $652');
    await page.waitForTimeout(450);
    await page.keyboard.press('Enter');
    await expect(part.getByRole('radio').first()).toBeChecked();
    await expect(part.getByRole('radio').first()).toBeFocused();
  });
  test('a letter key also works on the Continue button', async ({ page }) => {
    const part = await open(page, 'question');
    await part.getByRole('radio').first().click();
    await part.getByRole('button', { name: 'Continue' }).focus();
    await page.keyboard.press('b');
    await expect(part.getByRole('radio').nth(1)).toBeChecked();
  });
  test('an answered question does not take the focus when the app renders again', async ({
    page,
  }) => {
    const part = await open(page, 'question-rerender');
    await expect(part.locator('output')).toHaveText('3');
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });
  test('a failed answer sent by key keeps the focus', async ({ page }) => {
    const part = await open(page, 'question-flaky');
    await part.getByRole('radio').first().click();
    await page.keyboard.press('Enter');
    await expect(part.getByRole('alert')).toHaveText(retry);
    await expect(part.getByRole('radio').first()).toBeFocused();
  });
  test('a failure keeps the answer', async ({ page }) => {
    const part = await open(page, 'question-flaky');
    await part.getByRole('radio').nth(1).click();
    await part.getByRole('button', { name: 'Continue' }).click();
    await expect(part.getByRole('alert')).toHaveText(retry);
    await expect(part.getByRole('radio').nth(1)).toBeChecked();
    await part.getByRole('button', { name: 'Continue' }).click();
    await expect(part.locator('.part-ask')).toContainText('y Stainless');
    await expect(part.getByRole('button')).toHaveCount(0);
    expect(await isFocused(page)).toContain('y Stainless');
  });
});

test.describe('Answer', () => {
  test('a source opens on hover, focus and press, and closes on Escape', async ({ page }) => {
    const part = await open(page, 'answer');
    const card = part.locator('.part-card').first();
    await expect(card).toBeHidden();
    await part.getByRole('button', { name: 'Kestrel quote' }).hover();
    await expect(card).toBeVisible();
    await card.hover();
    await page.waitForTimeout(200);
    await expect(card).toBeVisible();
    await page.mouse.move(5, 5);
    await expect(card).toBeHidden();
    await part.getByRole('button', { name: 'Kestrel quote' }).click();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(400);
    await expect(card).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(card).toBeHidden();
    await page.keyboard.press('Tab');
    await expect(part.locator('.part-card').nth(1)).toBeVisible();
    await expect(part.locator('.part-card').nth(1)).toHaveCSS('opacity', '1');
  });
  test('a long source stays inside a narrow answer', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const part = await open(page, 'answer-long');
    await part.getByRole('button').first().click();
    await expect(part.locator('.part-card').first()).toBeVisible();
    const box = (await part.locator('.part-card').first().boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await page.keyboard.press('Tab');
    await expect(part.getByRole('link').first()).toBeFocused();
    await expect((await open(page, 'answer-writing')).getByRole('status')).toHaveText('Writing');
  });
});

test.describe('Message', () => {
  test('Enter sends, Shift and Enter adds a line, and the box stays still', async ({ page }) => {
    const part = await open(page, 'message');
    const box = part.getByLabel('Message');
    const place = await box.boundingBox();
    await expect(part.getByRole('button', { name: 'Send' })).toBeDisabled();
    await box.fill('  ');
    await box.press('Enter');
    await expect(part.getByRole('status')).toBeEmpty();
    await box.fill('Is there a faster one?');
    await box.press('Shift+Enter');
    await box.pressSequentially('Or a cheaper one?');
    await box.press('Enter');
    await expect(part.getByRole('status')).toHaveText(/faster one\?\s*Or a cheaper/);
    await expect(box).toHaveValue('');
    await expect(box).toBeFocused();
    expect(await box.boundingBox()).toEqual(place);
    await part.getByRole('button', { name: 'Speed: Fast' }).click();
    await expect(part.getByRole('button', { name: 'Speed: Careful' })).toBeVisible();
  });
  test('a long message keeps its lines and leaves the rest of the page free', async ({ page }) => {
    const part = await open(page, 'message');
    await part.getByLabel('Message').fill(`one\ntwo\n${'word '.repeat(1000)}`);
    await part.getByLabel('Message').press('Enter');
    const sent = part.locator('.part-sent p');
    expect(await sent.innerText()).toMatch(/^one\ntwo\n/);
    expect((await sent.boundingBox())!.height).toBeLessThanOrEqual(98);
  });
  test('a failure keeps the text', async ({ page }) => {
    const part = await open(page, 'message-flaky');
    await part.getByLabel('Message').fill('Hello');
    await part.getByRole('button', { name: 'Send' }).click();
    await expect(part.getByRole('alert')).toHaveText(retry);
    await expect(part.getByLabel('Message')).toHaveValue('Hello');
    await part.getByLabel('Message').press('Enter');
    await expect(part.getByLabel('Message')).toHaveValue('');
  });
});

test('the element styles of the app do not leak in', async ({ page }) => {
  await page.goto('/test/states.html');
  await expect(page.locator('section[data-state]')).toHaveCount(ids.length + 21);
  expect(
    await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '.part-panel, .part-box, .part-panel *, .part-box *, .part-sent *',
        ),
      ]
        .filter((el) => !el.closest('.part-rolling'))
        .filter((el) => {
          const { letterSpacing, color, fontFamily, borderTopColor, borderTopWidth } =
            getComputedStyle(el);
          return (
            ['3px', '4px'].includes(letterSpacing) ||
            ['rgb(128, 0, 128)', 'rgb(255, 0, 0)'].includes(color) ||
            fontFamily === 'serif' ||
            (borderTopWidth === '5px' && borderTopColor === 'rgb(255, 0, 0)')
          );
        })
        .map((el) => el.outerHTML.slice(0, 120)),
    ),
  ).toEqual([]);
});

for (const width of [320, 440, 1200]) {
  test(`no part is wider than a ${width} px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/test/states.html');
    await expect(page.locator('section[data-state]')).toHaveCount(ids.length + 21);
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll('.part-panel, .part-box, .part-panel *, .part-box *')]
          .filter((el) => !el.closest('.part-card'))
          .filter((el) => {
            const scroller = el.parentElement?.closest(
              'pre, .part-scroll, .part-board, [class*=scroll]',
            );
            return !scroller || getComputedStyle(scroller).overflowX === 'visible';
          })
          .filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth)
          .map((el) => el.outerHTML.slice(0, 120)),
      ),
    ).toEqual([]);
  });
}
