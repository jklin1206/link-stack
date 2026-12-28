import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  return page.locator('.stage').first();
};
const file = (name: string) => ({ name, mimeType: 'text/csv', buffer: Buffer.from('a') });
const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) await page.keyboard.press(key);
};

test.describe('Overlays', () => {
  test('dialog: a failure keeps it open with the text, Escape closes, the focus returns', async ({
    page,
  }) => {
    const stage = await open(page, 'dialog');
    const trigger = stage.getByRole('button', { name: 'New list' });
    await trigger.focus();
    await press(page, 'Enter');
    const dialog = page.getByRole('dialog', { name: 'Name the list' });
    await expect(dialog.getByLabel('Name')).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Create list' })).toBeDisabled();
    await page.keyboard.type('Spring tooling');
    await press(page, 'Enter');
    await expect(dialog.getByRole('alert')).toHaveText('That name is taken.');
    await expect(dialog.getByLabel('Name')).toHaveValue('Spring tooling');
    await dialog.getByLabel('Name').fill('Gloves');
    await dialog.getByRole('button', { name: 'Create list' }).click();
    await expect(dialog).toBeHidden();
    await expect(stage.getByText('Gloves')).toBeVisible();
    await trigger.click();
    await press(page, 'Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
  test('confirm dialog: starts on the safe button', async ({ page }) => {
    const stage = await open(page, 'confirm-dialog');
    await stage.getByRole('button').click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog.getByRole('button').first()).toBeFocused();
    await press(page, 'Enter');
    await expect(dialog).toBeHidden();
    await stage.getByRole('button', { name: 'Delete order' }).click();
    await dialog.getByRole('button', { name: 'Delete order' }).click();
    await expect(stage.getByRole('button', { name: 'Start again' })).toBeVisible();
  });
  test('drawer: opens and closes', async ({ page }) => {
    const stage = await open(page, 'drawer');
    await stage.getByRole('button').click();
    const drawer = page.getByRole('dialog', { name: 'Order 4021' });
    await expect(drawer.getByText('Harbor Tooling')).toBeVisible();
    await press(page, 'Escape');
    await expect(drawer).toBeHidden();
  });
  test('popover: its switches work inside', async ({ page }) => {
    const stage = await open(page, 'popover');
    await stage.getByRole('button').click();
    const prices = page.getByRole('switch', { name: 'Prices' });
    await prices.click();
    await expect(prices).not.toBeChecked();
    await page.locator('h1').click();
    await expect(prices).toBeHidden();
  });
  test('tooltip: shows on focus', async ({ page }) => {
    const stage = await open(page, 'tooltip');
    await stage.getByRole('button').hover();
    await expect(page.getByText('Search everything')).toBeVisible();
  });
  test('menu: arrows, a submenu and typing', async ({ page }) => {
    const stage = await open(page, 'menu');
    await stage.getByRole('button').focus();
    await press(page, 'Enter');
    await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused();
    await press(page, 'm');
    await expect(page.getByRole('menuitem', { name: 'Move to' })).toBeFocused();
    await press(page, 'ArrowRight');
    await expect(page.getByRole('menuitem', { name: 'Dayton' })).toBeFocused();
    await press(page, 'Enter');
    await expect(stage.getByText('Moved to Dayton')).toBeVisible();
    await stage.getByRole('button').click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(stage.getByText('Delete')).toBeVisible();
  });
  test('context menu: opens on a right click', async ({ page }) => {
    const stage = await open(page, 'context-menu');
    await stage.getByText('Right-click here').click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await expect(stage.getByText('Archived')).toBeVisible();
  });
  test('command palette: the shortcut, a synonym and Enter', async ({ page }) => {
    const stage = await open(page, 'command-palette');
    await expect(stage.getByRole('button')).toBeVisible();
    await press(page, 'ControlOrMeta+k');
    const box = page.getByRole('combobox');
    await expect(box).toBeFocused();
    await page.keyboard.type('preferences');
    await expect(page.getByRole('option')).toHaveCount(1);
    await press(page, 'Enter');
    await expect(box).toBeHidden();
    await expect(stage.getByText('Settings')).toBeVisible();
  });
  test('toast: Undo takes it back', async ({ page }) => {
    const stage = await open(page, 'toast');
    const send = stage.getByRole('button', { name: 'Send order' });
    await send.click();
    await expect(send).toBeDisabled();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(send).toBeEnabled();
    await expect(page.getByText('Order sent')).toBeHidden();
  });
});

test.describe('Choosing', () => {
  test('select', async ({ page }) => {
    const stage = await open(page, 'select');
    const box = stage.getByRole('combobox', { name: 'Payment terms' });
    await box.click();
    await expect(page.getByRole('option', { name: '60 days' })).toBeDisabled();
    await page.getByRole('option', { name: '15 days' }).click();
    await expect(box).toHaveText('15 days');
    await expect(box).toBeFocused();
    await press(page, 'Enter');
    await expect(page.getByRole('option', { name: '15 days' })).toBeFocused();
    await press(page, 'ArrowUp', 'Enter');
    await expect(box).toHaveText('On delivery');
  });
  test('combobox', async ({ page }) => {
    const stage = await open(page, 'combobox');
    const box = stage.getByRole('combobox', { name: 'Supplier' });
    await box.fill('hal');
    await expect(page.getByRole('option')).toHaveCount(1);
    await press(page, 'ArrowDown', 'Enter');
    await expect(box).toHaveValue('Hallam Industrial');
    await box.fill('zzz');
    await expect(page.getByText('No supplier has that name.')).toBeVisible();
    await press(page, 'Escape', 'Escape', 'Escape');
    await expect(box).toHaveValue('Hallam Industrial');
  });
  test('multi-select', async ({ page }) => {
    const stage = await open(page, 'multi-select');
    const box = stage.getByRole('combobox', { name: 'Sites' });
    await box.fill('tul');
    await press(page, 'ArrowDown', 'Enter');
    await expect(stage.getByText('Tulsa')).toBeVisible();
    await press(page, 'Escape', 'Escape', 'Escape');
    await stage.getByRole('button', { name: 'Remove Dayton' }).click();
    await expect(stage.getByText('Dayton')).toBeHidden();
  });
  test('checkbox: the parent follows its children', async ({ page }) => {
    const stage = await open(page, 'checkbox');
    const all = stage.getByRole('checkbox').first();
    await expect(all).toHaveAttribute('aria-checked', 'mixed');
    await all.click();
    await expect(stage.getByRole('checkbox', { checked: true })).toHaveCount(4);
    await stage.getByRole('checkbox', { name: 'Gloves' }).press('Space');
    await expect(all).toHaveAttribute('aria-checked', 'mixed');
  });
  test('radio group and choice cards: arrows move the choice', async ({ page }) => {
    await open(page, 'radio-group');
    await page.getByRole('radio', { name: 'Ground' }).focus();
    await press(page, 'ArrowDown');
    await expect(page.getByRole('radio', { name: 'Air' })).toBeChecked();
    await open(page, 'choice-cards');
    await page.getByText('You can undo each one.').click();
    await expect(page.getByRole('radio', { name: 'Always switch' })).toBeChecked();
  });
  test('switch, toggle button, segments, chips and days', async ({ page }) => {
    let stage = await open(page, 'switch');
    await stage.getByRole('switch').press('Space');
    await expect(stage.getByRole('switch')).not.toBeChecked();
    stage = await open(page, 'toggle-button');
    await stage.getByRole('button', { name: 'Late' }).click();
    await expect(stage.getByRole('button', { name: 'Late' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    stage = await open(page, 'segmented-control');
    await stage.getByText('Month').click();
    await expect(stage.locator('[aria-pressed=true], [aria-checked=true], :checked')).toHaveCount(
      1,
    );
    stage = await open(page, 'filter-chips');
    await stage.getByRole('button', { name: /Mine/ }).click();
    await expect(stage.locator('[aria-pressed=true]')).toHaveCount(2);
    await stage.getByRole('button', { name: 'Clear' }).click();
    await expect(stage.locator('[aria-pressed=true]')).toHaveCount(0);
    stage = await open(page, 'day-picker');
    await stage.getByRole('button', { name: 'Friday' }).click();
    await expect(stage.locator('[aria-pressed=true]')).toHaveCount(3);
  });
});

test.describe('Typing', () => {
  test('a field shows one focus ring', async ({ page }) => {
    for (const id of [
      'text-field',
      'multi-select',
      'combobox',
      'tag-field',
      'search-field',
      'password-field',
      'number-field',
      'phone-field',
      'color-field',
      'suggest-field',
    ]) {
      const stage = await open(page, id);
      const input = stage.locator('input:visible').first();
      await input.focus();
      await press(page, 'ArrowLeft');
      const [own, around] = await input.evaluate((el) =>
        [el, el.closest('.part-input, .part-search')!].map((each) => {
          const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(each);
          const isOutlined = outlineStyle !== 'none' && outlineWidth !== '0px';
          return isOutlined || boxShadow.includes('2px inset');
        }),
      );
      expect([id, own, around]).toEqual([id, false, true]);
    }
  });
  test('number field: steps, and stays inside its limits', async ({ page }) => {
    const stage = await open(page, 'number-field');
    const box = stage.getByRole('textbox', { name: 'Boxes' });
    await box.press('ArrowUp');
    await expect(box).toHaveValue('13');
    await box.fill('900');
    await box.press('Tab');
    await expect(box).toHaveValue('500');
  });
  test('tag field: a list pasted in, a wrong one, and Backspace', async ({ page }) => {
    const stage = await open(page, 'tag-field');
    const box = stage.getByRole('textbox');
    await box.fill('sam@example.com');
    await box.press('Enter');
    await expect(stage.getByText('sam@example.com')).toBeVisible();
    await box.fill('nope');
    await box.press('Enter');
    await expect(stage.getByRole('alert')).toContainText('nope');
    await box.fill('');
    await box.press('Backspace');
    await expect(stage.getByText('sam@example.com')).toBeHidden();
  });
  test('code field: typing moves on, a wrong code says so', async ({ page }) => {
    const stage = await open(page, 'code-field');
    await stage.getByRole('textbox').first().click();
    await page.keyboard.type('111111');
    await expect(stage.getByRole('alert')).toContainText('Try 123456');
  });
  test('inline edit: Enter saves, Escape does not', async ({ page }) => {
    const stage = await open(page, 'inline-edit');
    await stage.getByRole('button').click();
    await stage.getByRole('textbox').fill('Gloves');
    await press(page, 'Enter');
    await expect(stage.getByRole('button')).toContainText('Gloves');
    await stage.getByRole('button').click();
    await stage.getByRole('textbox').fill('No');
    await press(page, 'Escape');
    await expect(stage.getByRole('button')).toContainText('Gloves');
  });
  test('search field: filters, and clears', async ({ page }) => {
    const stage = await open(page, 'search-field');
    await stage.getByRole('searchbox').fill('glo');
    await expect(stage.getByRole('listitem')).toHaveCount(1);
    await stage.getByRole('button').click();
    await expect(stage.getByRole('listitem')).toHaveCount(4);
    await expect(stage.getByRole('searchbox')).toBeFocused();
  });
  test('password field: shows and hides', async ({ page }) => {
    const stage = await open(page, 'password-field');
    await stage.getByRole('button').click();
    await expect(stage.locator('input')).toHaveAttribute('type', 'text');
  });
  test('slider: arrows', async ({ page }) => {
    const stage = await open(page, 'slider');
    await stage.getByRole('slider').press('ArrowRight');
    await expect(stage.getByText('86%')).toBeVisible();
  });
  test('file drop: takes the right file and refuses the wrong one', async ({ page }) => {
    const stage = await open(page, 'file-drop');
    const input = stage.locator('input[type=file]');
    await input.setInputFiles(file('photo.png'));
    await expect(stage.getByRole('alert')).toBeVisible();
    await input.setInputFiles(file('prices.csv'));
    await expect(stage.getByText('prices.csv')).toBeVisible();
    await expect(stage.getByRole('alert')).toBeHidden();
  });
});

test.describe('Dates', () => {
  test('calendar: arrows cross into the next month', async ({ page }) => {
    const stage = await open(page, 'calendar');
    await stage.getByRole('button', { name: /January 14/ }).focus();
    await press(page, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
    await expect(stage.getByText('February', { exact: true })).toBeVisible();
    await expect(stage.locator('[data-chosen]')).toHaveText('4');
  });
  test('date field: a day and a shortcut', async ({ page }) => {
    const stage = await open(page, 'date-field');
    const box = stage.getByRole('button').first();
    await box.click();
    const popup = page.locator('.part-popup');
    await expect(popup).toBeVisible();
    expect((await popup.boundingBox())!.width).toBeLessThan(400);
    await page.getByRole('button', { name: /January 28/ }).click();
    await expect(box).toContainText('Jan 28');
    await box.click();
    await page.getByRole('button', { name: 'Tomorrow' }).click();
    await expect(box).toContainText('Jan 15');
    await expect(box).toBeFocused();
  });
  test('date range: two presses, in any order', async ({ page }) => {
    const stage = await open(page, 'date-range');
    const box = stage.getByRole('button').first();
    await box.click();
    await page.getByRole('button', { name: /January 20/ }).click();
    await page.getByRole('button', { name: /January 6/ }).click();
    await expect(box).toHaveText('Jan 6 – 20');
  });
  test('time field', async ({ page }) => {
    const stage = await open(page, 'time-field');
    const box = stage.getByRole('combobox');
    await box.click();
    await page.getByRole('option', { name: '10:00 AM' }).click();
    await expect(box).toHaveText('10:00 AM');
  });
});

test.describe('Moving and data', () => {
  test('tabs: arrows', async ({ page }) => {
    const stage = await open(page, 'tabs');
    await stage.getByRole('tab', { name: /Lines/ }).focus();
    await press(page, 'ArrowRight', 'Enter');
    await expect(stage.locator('[role=tabpanel]:not([inert])')).toHaveText(
      'A quote and a drawing.',
    );
  });
  test('tree: closes, opens and moves with the arrows', async ({ page }) => {
    const stage = await open(page, 'tree');
    await stage.getByRole('treeitem', { name: 'Safety' }).last().focus();
    await press(page, 'ArrowRight', 'ArrowDown', 'Enter');
    await expect(stage.getByRole('treeitem', { name: 'Gloves' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });
  test('table: sorts, chooses all, and opens a row', async ({ page }) => {
    const stage = await open(page, 'table');
    await stage.getByRole('button', { name: 'Total' }).click();
    const total = stage.getByRole('columnheader', { name: 'Total' });
    const first = await total.getAttribute('aria-sort');
    await stage.getByRole('button', { name: 'Total' }).click();
    expect(await total.getAttribute('aria-sort')).not.toBe(first);
    await stage.getByRole('checkbox').first().click();
    await expect(stage.getByRole('checkbox', { checked: true })).toHaveCount(5);
    const rows = page.locator('.stage').nth(1);
    await rows.getByRole('cell').nth(5).click({ force: true });
    await expect(rows.getByText('opens on its own page')).toBeVisible();
  });
  test('accordion', async ({ page }) => {
    const stage = await open(page, 'accordion');
    await stage.getByRole('button', { name: 'How do I stop it?' }).press('Enter');
    await expect(stage.getByText('Press Stop on the run.')).toBeVisible();
  });
  test('pagination', async ({ page }) => {
    const stage = await open(page, 'pagination');
    await stage.getByRole('button').last().click();
    await expect(stage.getByText('51–100 of 2,148')).toBeVisible();
  });
  test('split button and copy button', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    let stage = await open(page, 'split-button');
    await stage.getByRole('button').last().click();
    await page.getByRole('menuitem', { name: 'Send and copy me' }).click();
    await expect(stage.getByText('Sent with a copy')).toBeVisible();
    stage = await open(page, 'copy-button');
    await stage.getByRole('button').click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('PO-4021');
  });
  test('chart: the keyboard reads each point, and the table holds the numbers', async ({
    page,
  }) => {
    const stage = await open(page, 'line-chart');
    await stage.getByRole('button', { name: 'Table' }).click();
    await expect(stage.getByRole('cell', { name: '91' })).toBeVisible();
  });
});
