import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const state = (page: Page, id: string) => page.goto(`/test/states.html?state=${id}`);
const said = (page: Page) => page.locator('output');

const paste = async (page: Page, text: string) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate((copied) => navigator.clipboard.writeText(copied), text);
  await page.keyboard.press('ControlOrMeta+v');
};

test.describe('Phone field', () => {
  test('digits get their marks while they are typed', async ({ page }) => {
    await state(page, 'phone-us');
    const box = page.getByRole('textbox', { name: 'Phone' });
    await box.pressSequentially('2125550123');
    await expect(box).toHaveValue('(212) 555-0123');
    await expect(said(page)).toHaveText('+12125550123 true');
    await box.press('Backspace');
    await expect(said(page)).toHaveText('+1212555012 false');
  });
  test('a pasted number sets the country, with + and with 00', async ({ page }) => {
    await state(page, 'phone-us');
    const box = page.getByRole('textbox', { name: 'Phone' });
    await box.focus();
    await paste(page, '+44 (20) 7946 0958');
    await expect(page.getByLabel('Country: United Kingdom, +44')).toBeVisible();
    await expect(said(page)).toHaveText('+442079460958 true');
    await box.press('ControlOrMeta+a');
    await paste(page, '0033 6 12 34 56 78');
    await expect(page.getByLabel('Country: France, +33')).toBeVisible();
    await expect(said(page)).toHaveText('+33612345678 true');
    await box.press('ControlOrMeta+a');
    await box.pressSequentially('+4930123456');
    await expect(page.getByLabel('Country: Germany, +49')).toBeVisible();
    await expect(said(page)).toHaveText('+4930123456 true');
  });
  test('a whole number pasted into the middle of another takes its place', async ({ page }) => {
    await state(page, 'phone-set');
    const box = page.getByRole('textbox', { name: 'Phone' });
    await box.focus();
    await box.evaluate((input: HTMLInputElement) => input.setSelectionRange(6, 6));
    await paste(page, '+442079460958');
    await expect(said(page)).toHaveText('+442079460958 true');
  });
  test('the country that starts with the words comes first', async ({ page }) => {
    await state(page, 'phone-us');
    await page.getByLabel(/^Country: /).click();
    const find = page.getByLabel('Find a country');
    for (const [words, name] of [
      ['india', 'India+91'],
      ['netherl', 'Netherlands+31'],
      ['uk', 'United Kingdom+44'],
      ['usa', 'United States+1'],
      ['+81', 'Japan+81'],
    ] as const) {
      await find.fill(words);
      await expect(page.getByRole('option').first()).toHaveText(name);
    }
    await find.fill('india');
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Country: India, +91')).toBeVisible();
  });
  test('the zero of a number inside the country goes away', async ({ page }) => {
    await state(page, 'phone-gb');
    const box = page.getByRole('textbox', { name: 'Phone' });
    await box.pressSequentially('02079460958');
    await expect(said(page)).toHaveText('+442079460958 true');
  });
  test('a form sends the whole number, and a German zero goes away too', async ({ page }) => {
    await state(page, 'phone-us');
    await page.getByLabel(/^Country: /).click();
    await page.getByLabel('Find a country').pressSequentially('germany');
    await page.keyboard.press('Enter');
    const box = page.getByRole('textbox', { name: 'Phone' });
    await box.pressSequentially('030123456');
    await expect(said(page)).toHaveText('+4930123456 true');
    const sent = await page
      .locator('form')
      .evaluate((form: HTMLFormElement) => [...new FormData(form)]);
    expect(sent).toEqual([['phone', '+4930123456']]);
  });
  test('Backspace and Delete on a mark take the digit beside it, and the caret stays', async ({
    page,
  }) => {
    await state(page, 'phone-set');
    const box = page.getByRole('textbox', { name: 'Phone' });
    const put = (at: number) =>
      box.evaluate((input: HTMLInputElement, to) => input.setSelectionRange(to, to), at);
    await box.focus();
    await put(10);
    await box.press('Backspace');
    await expect(said(page)).toHaveText('+1212550123 false');
    await box.press('5');
    await expect(said(page)).toHaveText('+12125550123 true');
    await put(9);
    await box.press('Delete');
    await expect(said(page)).toHaveText('+1212555123 false');
    await put(2);
    await box.press('9');
    await expect(box).toHaveValue('(291) 255-5123');
    expect(await box.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(3);
  });
  test('a pasted number loses the zero in brackets, and keeps the country that was chosen', async ({
    page,
  }) => {
    await state(page, 'phone-us');
    const box = page.getByRole('textbox', { name: 'Phone' });
    const country = page.getByLabel(/^Country: /);
    for (const [typed, held] of [
      ['+49 (0)30 123456', '+4930123456 true'],
      ['+44 (0)20 7946 0958', '+442079460958 true'],
      ['+39 06 1234 5678', '+390612345678 true'],
    ] as const) {
      await box.fill(typed);
      await expect(said(page)).toHaveText(held);
    }
    await country.click();
    await page.getByLabel('Find a country').pressSequentially('canada');
    await page.keyboard.press('Enter');
    await box.fill('+1 416 555 0123');
    await expect(said(page)).toHaveText('+14165550123 true');
    await expect(country).toContainText('CA');
  });
  test('typing over a mark and a digit replaces both', async ({ page }) => {
    await state(page, 'phone-set');
    const box = page.getByRole('textbox', { name: 'Phone' });
    await box.focus();
    await box.evaluate((input: HTMLInputElement) => input.setSelectionRange(9, 11));
    await box.press('9');
    await expect(said(page)).toHaveText('+12125559123 true');
  });
  test('the country list finds by name and by code, and Escape changes nothing', async ({
    page,
  }) => {
    await state(page, 'phone-set');
    const country = page.getByLabel(/^Country: /);
    await country.press('Enter');
    await page.getByLabel('Find a country').pressSequentially('norw');
    await expect(page.getByRole('option')).toHaveText(['Norway+47']);
    await page.keyboard.press('Enter');
    await expect(said(page)).toContainText('+472125550123');
    await expect(country).toContainText('NO');
    await country.click();
    await page.getByLabel('Find a country').pressSequentially('+81');
    await expect(page.getByRole('option', { name: 'Japan' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('option')).toHaveCount(0);
    await expect(country).toContainText('NO');
    await expect(country).toBeFocused();
  });
  test('it never holds more than 15 digits, and a number without a country keeps its digits', async ({
    page,
  }) => {
    await state(page, 'phone-us');
    const box = page.getByRole('textbox', { name: 'Phone' });
    await box.pressSequentially('12345678901234567890');
    expect((await said(page).textContent())!.replace(/\D/g, '').length).toBeLessThanOrEqual(15);
    await state(page, 'phone-odd');
    await expect(box).toHaveValue('(555) 012-3');
  });
});

test.describe('Color field', () => {
  test('a code is read in three ways, and a wrong one says so', async ({ page }) => {
    await state(page, 'color-grey');
    const box = page.getByRole('textbox', { name: 'Color' });
    await box.fill('1F6F54');
    await box.press('Enter');
    await expect(said(page)).toHaveText('#1f6f54');
    await box.fill('#abc');
    await box.press('Enter');
    await expect(said(page)).toHaveText('#aabbcc');
    await expect(box).toHaveValue('#aabbcc');
    await box.fill('#2b59c3ff');
    await box.press('Tab');
    await expect(page.getByText('Use three or six digits')).toBeVisible();
    await expect(said(page)).toHaveText('#aabbcc');
    await box.fill('sky');
    await box.press('Tab');
    await expect(page.getByText('Use three or six digits')).toBeVisible();
    await expect(box).toHaveAttribute('aria-invalid', 'true');
    await expect(said(page)).toHaveText('#aabbcc');
  });
  test('the area and the hue work by mouse and by keyboard', async ({ page }) => {
    await state(page, 'color-grey');
    await page.getByRole('button', { name: 'Choose color by eye' }).click();
    const area = page.getByRole('slider', { name: 'Depth and light' });
    const box = (await area.boundingBox())!;
    await page.mouse.move(box.x + 100, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width + 50, box.y - 50, { steps: 5 });
    await page.mouse.up();
    await expect(area).toHaveAttribute('aria-valuetext', 'Depth 100%, light 100%');
    await area.press('Shift+ArrowLeft');
    await area.press('ArrowDown');
    await expect(area).toHaveAttribute('aria-valuetext', 'Depth 90%, light 99%');
    const before = await said(page).textContent();
    await page.getByRole('slider', { name: 'Hue' }).press('ArrowRight');
    await expect(said(page)).not.toHaveText(before!);
    await page.keyboard.press('Escape');
    await expect(area).toBeHidden();
    await expect(page.getByRole('button', { name: 'Choose color by eye' })).toBeFocused();
  });
  test('the hue stays when the color goes through black', async ({ page }) => {
    await state(page, 'color-grey');
    await page.getByRole('button', { name: 'Choose color by eye' }).click();
    const area = page.getByRole('slider', { name: 'Depth and light' });
    const hue = page.getByRole('slider', { name: 'Hue' });
    const before = await hue.inputValue();
    for (let at = 0; at < 10; at += 1) await area.press('Shift+ArrowDown');
    await expect(said(page)).toHaveText('#000000');
    await expect(hue).toHaveValue(before);
    for (let at = 0; at < 8; at += 1) await area.press('Shift+ArrowUp');
    await expect(hue).toHaveValue(before);
    await expect(said(page)).not.toHaveText('#000000');
  });
  test('the hue stays when a grey is typed', async ({ page }) => {
    await state(page, 'color-grey');
    const box = page.getByRole('textbox', { name: 'Color' });
    for (const code of ['#00aa00', '#888888']) {
      await box.fill(code);
      await box.press('Enter');
      await expect(said(page)).toHaveText(code);
    }
    await page.getByRole('button', { name: 'Choose color by eye' }).click();
    await expect(page.getByRole('slider', { name: 'Hue' })).toHaveValue('120');
  });
  test('what the app sets wins over a code half typed, and a locked field closes', async ({
    page,
  }) => {
    await state(page, 'color-grey');
    const box = page.getByRole('textbox', { name: 'Color' });
    await box.fill('#abc');
    await page.evaluate(() => dispatchEvent(new Event('replace')));
    await expect(box).toHaveValue('#123456');
    await box.press('Tab');
    await expect(said(page)).toHaveText('#123456');
    await page.getByRole('button', { name: 'Choose color by eye' }).click();
    await expect(page.getByRole('slider', { name: 'Hue' })).toBeVisible();
    await page.evaluate(() => dispatchEvent(new Event('disable')));
    await expect(page.getByRole('slider', { name: 'Hue' })).toHaveCount(0);
  });
  test('on a small phone the whole panel fits', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/#color-field');
    await page.getByRole('button', { name: /by eye/ }).click();
    const panel = page.locator('.part-color-popup');
    await expect(panel).toBeVisible();
    expect(await panel.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  });
  test('a saved color has a name, and says that it is the chosen one', async ({ page }) => {
    await page.goto('/#color-field');
    const stage = page.locator('.stage').first();
    await stage.getByRole('button', { name: 'Choose trail color by eye' }).press('Enter');
    await expect(page.getByRole('button', { name: 'Lake' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('button', { name: 'Clay' }).click();
    await expect(stage.getByRole('textbox')).toHaveValue('#b4532a');
    await expect(page.getByRole('button', { name: 'Clay' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

test.describe('Suggest field', () => {
  test('any text stays, and Enter does not swap it for a suggestion', async ({ page }) => {
    await state(page, 'suggest-form');
    const box = page.getByRole('combobox', { name: 'City' });
    await box.pressSequentially('Os');
    await expect(page.getByRole('option')).toHaveCount(2);
    await box.press('Enter');
    await expect(box).toHaveValue('Os');
    await box.press('Escape');
    await expect(page.getByRole('option')).toHaveCount(0);
    await expect(box).toHaveValue('Os');
    await box.press('Escape');
    await expect(box).toHaveValue('Os');
    await box.press('Enter');
    await expect(said(page)).toHaveText('Os');
  });
  test('an arrow key or a press takes a suggestion', async ({ page }) => {
    await state(page, 'suggest-form');
    const box = page.getByRole('combobox', { name: 'City' });
    await box.pressSequentially('os');
    await box.press('ArrowDown');
    await box.press('Enter');
    await expect(box).toHaveValue('Oslo');
    await box.fill('osa');
    await page.getByRole('option', { name: 'Osaka' }).click();
    await expect(box).toHaveValue('Osaka');
    await box.press('Tab');
    await box.click();
    await expect(page.getByRole('option')).toHaveText(['Oslo', 'Osaka']);
    await box.fill('Lima');
    await expect(page.locator('.part-suggestions')).toBeHidden();
  });
});

test.describe('Hover card', () => {
  test('it opens on hover and on focus, and Escape closes it', async ({ page }) => {
    await page.goto('/#hover-card');
    const link = page.locator('.stage').first().getByRole('link', { name: 'Marta Lindqvist' });
    const card = page.locator('.part-hover-card');
    await link.hover();
    await expect(card).toContainText('Hut warden');
    await card.hover();
    await page.waitForTimeout(400);
    await expect(card).toBeVisible();
    await page.mouse.move(5, 5);
    await expect(card).toBeHidden();
    await page.keyboard.press('Tab');
    await link.focus();
    await expect(card).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(card).toBeHidden();
    await expect(link).toBeFocused();
  });
  test('Escape closes only the card, not the dialog around it', async ({ page }) => {
    await state(page, 'hover-dialog');
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByRole('link', { name: 'Marta' }).hover();
    await expect(page.locator('.part-hover-card')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.part-hover-card')).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Team' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Team' })).toBeHidden();
  });
});
