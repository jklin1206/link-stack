import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string, nth = 0) => {
  await page.goto(`/#${id}`);
  const stage = page.locator('.stage').nth(nth);
  await stage.scrollIntoViewIfNeeded();
  return stage;
};
const chosen = (field: Locator) =>
  field.evaluate((input: HTMLInputElement) =>
    input.value.slice(input.selectionStart!, input.selectionEnd!),
  );
const paste = (field: Locator, text: string) =>
  field.evaluate((input: HTMLInputElement, pasted) => {
    input.select();
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', pasted);
    input.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
    );
  }, text);
const box = async (locator: Locator) => (await locator.boundingBox())!;

test.describe('Suggested and pasted values', () => {
  test('a suggested text is chosen by mouse and by tab, until the person types', async ({
    page,
  }) => {
    await open(page, 'text-field');
    const field = page.getByLabel('Order name');
    await field.click();
    expect(await chosen(field)).toBe('Flour order 18');
    await field.blur();
    await field.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    expect(await chosen(field)).toBe('Flour order 18');
    await page.keyboard.type('Rye');
    await field.blur();
    await field.click();
    expect(await chosen(field)).toBe('');
  });
  test('a suggested number is chosen by mouse and by tab', async ({ page }) => {
    await open(page, 'number-field');
    const field = page.getByLabel('Highest price');
    await field.click();
    expect(await chosen(field)).toBe('$2,500');
    await field.blur();
    await page.getByRole('button', { name: 'More' }).first().focus();
    await field.focus();
    expect(await chosen(field)).toBe('$2,500');
  });
  for (const text of ['$12,500.00', '12.500,00', ' 12 500 USD', 'US$12,500']) {
    test(`a pasted "${text}" is read`, async ({ page }) => {
      await open(page, 'number-field');
      const field = page.getByLabel('Highest price');
      await field.click();
      await paste(field, text);
      await expect(field).toHaveValue('$12,500');
      await field.blur();
      await expect(field).toHaveValue('$12,500');
    });
  }
  test('a paste after typing is shown too', async ({ page }) => {
    await open(page, 'number-field');
    const field = page.getByLabel('Highest price');
    await field.fill('7');
    await paste(field, '1.234,00');
    await expect(field).toHaveValue('$1,234');
  });
});

test.describe('Problems', () => {
  test('a refused tag stops being wrong the moment it is right', async ({ page }) => {
    const stage = await open(page, 'tag-field');
    const field = stage.getByRole('textbox').first();
    await field.fill('ana');
    await field.press('Enter');
    await expect(stage.getByRole('alert')).toBeVisible();
    await field.press('End');
    await field.pressSequentially('na');
    await expect(stage.getByRole('alert')).toBeVisible();
    await field.pressSequentially('@');
    await expect(stage.getByRole('alert')).toBeHidden();
  });
  test('a refusal by the server keeps the text and goes to the field', async ({ page }) => {
    const stage = await open(page, 'form-screen');
    await stage.getByRole('combobox', { name: 'Supplier' }).click();
    await page.getByRole('option', { name: 'Kestrel Supply' }).click();
    const where = stage.getByLabel('Deliver to');
    await where.fill('Dock 9');
    await stage.getByLabel('For the supplier').fill('Ring at the gate.');
    await stage.getByRole('button', { name: 'Create order' }).click();
    await expect(where).toBeFocused();
    await expect(where).toHaveValue('Dock 9');
    await expect(stage.getByLabel('For the supplier')).toHaveValue('Ring at the gate.');
    const list = stage.getByRole('group', { name: 'Problems' });
    await expect(list).toContainText('Dock 9 is closed');
    await expect(stage.getByRole('alert').filter({ hasText: 'Dock 9 is closed' })).toBeVisible();
    await where.fill('Dock 4');
    await expect(list).toBeHidden();
    await expect(stage.getByText('Dock 9 is closed')).toBeHidden();
  });
});

test.describe('Inline edit', () => {
  test('one outline, and the text does not move', async ({ page }) => {
    const stage = await open(page, 'inline-edit');
    const button = stage.getByRole('button', { name: /^Order name/ });
    const before = await box(button.locator('span'));
    const outer = await box(button);
    await button.press('Enter');
    const input = stage.getByRole('textbox', { name: 'Order name' });
    const after = await box(input);
    expect(Math.abs(after.x + 8 - before.x)).toBeLessThan(1);
    expect(Math.abs(after.y - outer.y)).toBeLessThan(1);
    expect(Math.abs(after.height - outer.height)).toBeLessThan(1);
    const lines = await input.evaluate((el) => {
      const found: string[] = [];
      for (let at: Element | null = el; at && !at.matches('.stage'); at = at.parentElement) {
        const style = getComputedStyle(at);
        if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth)) found.push(at.tagName);
        if (/0px 0px 0px [12]/.test(style.boxShadow)) found.push(`${at.tagName} shadow`);
      }
      return found;
    });
    expect(lines).toEqual(['INPUT']);
  });
  test('a press elsewhere saves, a failure keeps the text, Escape lets go of it', async ({
    page,
  }) => {
    const stage = await open(page, 'inline-edit', 2);
    await stage.getByRole('button').click();
    const input = stage.getByRole('textbox');
    await input.fill('Rose bed');
    await page.mouse.click(5, 5);
    await expect(stage.getByRole('alert')).toHaveText('That name is taken.');
    await expect(input).toHaveValue('Rose bed');
    await input.press('Escape');
    await expect(stage.getByRole('button')).toContainText('Herb bed');
    await expect(stage.getByRole('alert')).toBeHidden();
    await stage.getByRole('button').click();
    await stage.getByRole('textbox').fill('Bean rows');
    await page.mouse.click(5, 5);
    await expect(stage.getByRole('button')).toContainText('Bean rows');
  });
});

test.describe('Saving settings', () => {
  test('a row saves at once and says so beside itself', async ({ page }) => {
    const stage = await open(page, 'settings-screen');
    const row = stage.locator('.part-row', { hasText: 'Late orders' });
    await row.getByRole('switch', { name: 'Late orders' }).click();
    await expect(row.getByRole('status')).toHaveText('Saved');
    await expect(stage.getByRole('group', { name: 'Changes not saved' })).toBeHidden();
  });
  for (const size of [
    { width: 1440, height: 900 },
    { width: 390, height: 700 },
  ]) {
    test(`the save bar leaves the last row free at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      const stage = await open(page, 'settings-screen');
      await stage.getByRole('tab', { name: 'Pick-up' }).click();
      await stage.getByLabel('Street').fill('2 Mill Lane');
      const bar = stage.getByRole('group', { name: 'Changes not saved' });
      await expect(bar).toBeVisible();
      const last = stage.getByLabel('Note for drivers');
      await stage.locator('main').evaluate((main) => main.scrollTo(0, main.scrollHeight));
      const [field, over, frame] = [
        await box(last),
        await box(bar),
        await box(stage.locator('.part-app')),
      ];
      expect(field.y + field.height).toBeLessThanOrEqual(over.y);
      expect(over.y + over.height).toBeLessThanOrEqual(frame.y + frame.height);
      expect(
        await stage.locator('.part-app').evaluate((app) => app.scrollHeight - app.clientHeight),
      ).toBe(0);
      await bar.getByRole('button', { name: 'Save' }).click();
      await expect(bar).toBeHidden();
    });
  }
});

test.describe('Names and buttons', () => {
  test('a switch is named by its label, and its line describes it', async ({ page }) => {
    const stage = await open(page, 'switch');
    const first = stage.getByRole('switch').first();
    const label = await stage.locator('.part-switch > span > span').first().textContent();
    await expect(first).toHaveAccessibleName(label!);
  });
  test('an icon button can show its word', async ({ page }) => {
    const stage = await open(page, 'icon-button', 1);
    await expect(stage.getByRole('button', { name: 'Edit' })).toHaveText('Edit');
    const phone = stage.getByRole('button', { name: 'Share' });
    await expect(phone.getByText('Share')).toBeHidden();
    await page.setViewportSize({ width: 390, height: 800 });
    await expect(phone.getByText('Share')).toBeVisible();
    const size = await box(phone);
    expect(size.width).toBeGreaterThan(size.height);
  });
  test('a button keeps its width while its count is worked out', async ({ page }) => {
    const stage = await open(page, 'button', 5);
    const button = stage.getByRole('button', { name: /^Release/ });
    const before = (await box(button)).width;
    await expect(button).toHaveAccessibleName('Release berths');
    await stage.getByRole('button', { name: 'Count' }).click();
    await expect(button).toHaveAccessibleName('Release 3 berths');
    expect((await box(button)).width).toBe(before);
  });
  test('an approval that destroys is red', async ({ page }) => {
    const stage = await open(page, 'approval', 3);
    await expect(stage.getByRole('button', { name: 'Delete 12 photos' })).toHaveAttribute(
      'data-danger',
      '',
    );
  });
});

test.describe('Empty state', () => {
  test('has a heading, a picture and one main button', async ({ page }) => {
    const stage = await open(page, 'empty-state');
    await expect(stage.getByRole('heading', { name: 'No orders yet' })).toBeVisible();
    await expect(stage.locator('.part-button:not([data-quiet])')).toHaveCount(1);
    await expect(page.locator('.stage').nth(1).locator('[data-kind="done"]')).toBeVisible();
    await expect(page.locator('.stage').nth(2).locator('[data-kind="no-match"]')).toBeVisible();
    await expect(page.locator('.stage').nth(3).locator('svg.drawing')).toBeVisible();
  });
});

test.describe('Narrow', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  test('the card number keeps room for 16 digits', async ({ page }) => {
    const stage = await open(page, 'card-field');
    const number = stage.getByLabel('Card number').first();
    await number.fill('4242424242424242');
    expect(await number.evaluate((input) => input.scrollWidth - input.clientWidth)).toBe(0);
  });
  test('the bar of a form stays one row high', async ({ page }) => {
    const stage = await open(page, 'form-screen');
    const send = await box(stage.getByRole('button', { name: 'Create order' }));
    const cancel = await box(stage.getByRole('button', { name: 'Cancel' }));
    expect(cancel.y).toBe(send.y);
    expect(send.width + cancel.width).toBeGreaterThan(300);
  });
});

test.describe('Base', () => {
  test('more contrast wins over the look of a client', async ({ page }) => {
    await page.emulateMedia({ contrast: 'more' });
    await page.goto('/test/states.html?accent=%23ffd400');
    const look = await page
      .locator('.part-field')
      .first()
      .evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.getPropertyValue('--part-accent-line'), style.getPropertyValue('--part-ink')];
      });
    expect(look[0]).toBe(look[1]);
  });
  test('a title that gets the focus by code has no box for a mouse', async ({ page }) => {
    const stage = await open(page, 'empty-state');
    await stage.click();
    const outline = await stage.getByRole('heading').evaluate((el: HTMLElement) => {
      el.tabIndex = -1;
      el.focus({ focusVisible: true } as FocusOptions);
      return getComputedStyle(el).outlineStyle;
    });
    expect(outline).toBe('none');
  });
});

test.describe('By finger and in forced colors', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  test('a tap chooses a suggestion, and a tap elsewhere saves an edit', async ({ page }) => {
    await open(page, 'text-field');
    const field = page.getByLabel('Order name');
    await field.tap();
    expect(await chosen(field)).toBe('Flour order 18');
    const stage = await open(page, 'inline-edit');
    await stage.getByRole('button').tap();
    await stage.getByRole('textbox').fill('Gloves');
    await page.touchscreen.tap(5, 300);
    await expect(stage.getByRole('button')).toContainText('Gloves');
  });
  test('what the agent suggests in an approval is chosen on focus', async ({ page }) => {
    const stage = await open(page, 'approval', 1);
    const amount = stage.getByLabel('Kilos');
    await amount.tap();
    expect(await chosen(amount)).toBe('75');
  });
  test('forced colors win over the look of a client', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/test/states.html?accent=%23ffd400');
    const line = await page
      .locator('.part-field')
      .first()
      .evaluate((el) => getComputedStyle(el).getPropertyValue('--part-accent-line'));
    expect(line).toBe('Highlight');
  });
});
