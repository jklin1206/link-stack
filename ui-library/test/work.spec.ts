import { expect, test, type Page } from '@playwright/test';
import { screens } from './order';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  return page.locator('.stage').first();
};

test.describe('Flows', () => {
  test('hand over: a sentence, a plan that changes, the work, the end', async ({ page }) => {
    const stage = await open(page, 'hand-over');
    await stage.getByRole('textbox').fill('Find cheaper gloves');
    await stage.getByRole('textbox').press('Enter');
    await expect(stage.getByText('Here is the plan')).toBeVisible();
    await expect(stage.getByText('Find cheaper gloves')).toBeVisible();
    await stage
      .getByRole('listitem')
      .filter({ hasText: 'Ask three suppliers' })
      .getByRole('button', { name: /Leave out|Remove/ })
      .click();
    await stage.getByRole('button', { name: 'Start' }).click();
    await stage.getByRole('button', { name: 'Stop' }).click();
    await expect(stage.getByText('Stopped')).toBeVisible();
    await stage.getByRole('button', { name: 'Continue' }).click();
    await expect(stage.getByText('Done').first()).toBeVisible({ timeout: 6000 });
    await expect(stage.getByText('Ask three suppliers')).toBeHidden();
  });
  test('approve many: only what is right, and Undo', async ({ page }) => {
    const stage = await open(page, 'approve-many');
    await stage.getByRole('button', { name: 'Approve 3' }).click();
    await expect(stage.getByRole('cell', { name: 'Kestrel Supply', exact: true })).toBeHidden();
    await expect(stage.getByRole('cell', { name: 'Harbor Tooling', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(stage.getByRole('cell', { name: 'Kestrel Supply', exact: true })).toBeVisible();
  });
  test('fix problem: question, changes, and the work goes on', async ({ page }) => {
    const stage = await open(page, 'fix-problem');
    await stage.getByRole('button', { name: 'Fix it' }).click();
    await stage.getByRole('radio', { name: 'The new price list' }).click();
    await stage.getByRole('button', { name: 'Continue' }).click();
    await expect(stage.getByText('$41.00')).toBeVisible();
    await stage.getByRole('button', { name: 'Apply' }).click();
    await stage.getByRole('button', { name: 'Continue' }).last().click();
    await expect(stage.getByText('Sent the order')).toBeVisible({ timeout: 6000 });
  });
  test('import file: columns, a bad line, and the count', async ({ page }) => {
    const stage = await open(page, 'import-file');
    await stage.locator('input[type=file]').setInputFiles({
      name: 'prices.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('Description,Net\nDrill,12.50\nCollet,\nMill,38'),
    });
    await stage.getByRole('button', { name: /Check/ }).click();
    await expect(stage.getByText('Price is missing')).toBeVisible();
    await stage.getByRole('button', { name: /Import 2/ }).click();
    await expect(stage.getByText(/2 /).first()).toBeVisible();
    await expect(stage.getByText('Done').first()).toBeVisible();
  });
});

test.describe('Screens', () => {
  for (const id of screens) {
    test(`${id} fills a full page without errors, on a computer and a phone`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(`/#${id}/full`);
        await expect(page.locator('.full')).toBeVisible();
        const { scrollWidth, scrollHeight } = await page.evaluate(() => document.documentElement);
        expect(scrollWidth ?? width).toBeLessThanOrEqual(width);
        expect(scrollHeight ?? 844).toBeLessThanOrEqual(844);
        expect(await page.locator('.full').innerText()).not.toBe('');
      }
      expect(errors).toEqual([]);
    });
  }
  test('queue: search, filter, approve and undo', async ({ page }) => {
    const stage = await open(page, 'queue-screen');
    await stage.getByRole('button', { name: 'Approve Harbor' }).click();
    await expect(stage.getByRole('button', { name: 'Undo Harbor' })).toBeFocused();
    await page.keyboard.press('Enter');
    await stage.getByRole('button', { name: 'Filter' }).click();
    await page.getByRole('menuitem', { name: 'Site' }).click();
    await page
      .getByRole('menuitem', { name: 'Tulsa' })
      .or(page.getByRole('menuitemcheckbox', { name: 'Tulsa' }))
      .click();
    await expect(stage.getByText('Hallam Industrial')).toBeVisible();
    await expect(stage.getByText('Kestrel Supply')).toBeHidden();
  });
  test('review: J and K move, and an answer opens the next', async ({ page }) => {
    const stage = await open(page, 'review-screen');
    await expect(stage.getByText('1 of 3')).toBeVisible();
    await page.keyboard.press('j');
    await expect(stage.getByText('2 of 3')).toBeVisible();
    await page.keyboard.press('k');
    await stage.getByRole('button', { name: 'Pay' }).click();
    await expect(stage.getByText('Pay Kestrel Supply $834')).toBeVisible();
  });
  test('record: the agent changes the page, and Undo brings it back', async ({ page }) => {
    await page.goto('/#record-screen');
    const stage = page.locator('.stage').nth(1);
    await stage.getByRole('button', { name: 'Apply' }).click();
    await expect(stage.getByText('Kestrel Supply', { exact: true })).toBeVisible();
    await expect(stage.getByText('due Jan 19')).toBeVisible();
    await stage.getByRole('button', { name: 'Undo' }).click();
    await expect(stage.getByText('Kestrel Supply', { exact: true })).toBeHidden();
  });
  test('record on a phone: the agent has its own view', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#record-screen/full/1');
    await expect(page.getByRole('button', { name: 'Apply' })).toBeHidden();
    await page.getByRole('button', { name: 'Agent', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Apply' })).toBeVisible();
    await page.getByRole('button', { name: 'Back to the page' }).click();
    await expect(page.getByText('Choose who delivers')).toBeVisible();
  });
  test('the menu on a phone opens, and closes after a choice', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#queue-screen/full');
    await page.getByRole('button', { name: 'Open the menu' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'Suppliers' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  });
  test('chat: a starter asks, and an answer comes', async ({ page }) => {
    await page.goto('/#chat-screen');
    const fresh = page.locator('.stage').nth(1);
    await fresh.getByRole('button', { name: 'Compare glove prices' }).click();
    await expect(fresh.getByText('Reading the orders')).toBeVisible();
    await expect(fresh.getByText('Two orders are late.')).toBeVisible();
  });
  test('onboarding: going back keeps the answer', async ({ page }) => {
    const stage = await open(page, 'onboarding-screen');
    await stage.getByText('It reads one shared mailbox.').click();
    await stage.getByRole('button', { name: 'Continue' }).click();
    await expect(stage.getByText('Which sites do you order for?')).toBeVisible();
    await stage.getByRole('button', { name: 'Back' }).click();
    await expect(stage.getByRole('radio', { name: 'Email' })).toBeChecked();
  });
  test('sign in: a wrong password keeps the email', async ({ page }) => {
    const stage = await open(page, 'sign-in-screen');
    await stage.getByLabel('Email').fill('dana@example.com');
    await stage.getByLabel('Password', { exact: true }).fill('nope');
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('alert')).toContainText('do not match');
    await expect(stage.getByLabel('Email')).toHaveValue('dana@example.com');
  });
});

test.describe('Blocks', () => {
  test('ask selection: asks about the chosen words', async ({ page }) => {
    const stage = await open(page, 'ask-selection');
    await stage.getByText('Choose some words here').click({ clickCount: 3 });
    await page.getByRole('button', { name: 'Explain' }).click();
    await expect(stage.getByText('Explain “')).toBeVisible();
  });
  test('approval, suggestion and plan', async ({ page }) => {
    let stage = await open(page, 'approval');
    await stage.getByRole('button', { name: 'Pay' }).click();
    await expect(stage.getByText('It leaves the bank today.')).toBeVisible();
    stage = await open(page, 'suggestion');
    await stage.getByRole('button', { name: 'Set it up' }).click();
    await stage.getByRole('button', { name: 'Undo' }).click();
    await stage.getByRole('button', { name: 'No' }).click();
    await expect(stage.getByRole('button', { name: 'Bring it back' })).toBeVisible();
    stage = await open(page, 'plan');
    await stage.getByRole('button', { name: 'Start' }).click();
    await expect(stage.getByRole('button', { name: 'Stop' })).toBeVisible();
  });
  test('comments: ⌘ Enter posts, Enter does not', async ({ page }) => {
    const stage = await open(page, 'comments');
    const box = stage.getByRole('textbox');
    await box.fill('Fine by me');
    await box.press('Enter');
    await expect(stage.getByRole('listitem')).toHaveCount(2);
    await box.press('ControlOrMeta+Enter');
    await expect(stage.getByRole('listitem')).toHaveCount(3);
    await expect(box).toHaveValue('');
  });
  test('agent table: one cell goes back, the rest stays', async ({ page }) => {
    const stage = await open(page, 'agent-table');
    await stage
      .getByRole('button', { name: /^Put back/ })
      .first()
      .click();
    await expect(stage.getByText('Dayton')).toBeHidden();
    await expect(stage.getByText('2 cells from the agent')).toBeVisible();
    await stage.getByRole('button', { name: 'Keep all' }).click();
    await expect(stage.getByText('Tulsa')).toBeVisible();
  });
  test('schedule: the sentence follows, and Save waits for a change', async ({ page }) => {
    const stage = await open(page, 'schedule');
    await expect(stage.getByRole('button', { name: 'Save' })).toBeDisabled();
    await stage.getByRole('button', { name: 'Friday' }).click();
    await expect(stage.getByText(/Friday at 8:00/)).toBeVisible();
    await stage.getByRole('button', { name: 'Save' }).click();
    await expect(stage.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
  test('invite people: a wrong email is caught', async ({ page }) => {
    const stage = await open(page, 'invite-people');
    await stage.getByRole('textbox').fill('nope');
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('alert')).toBeVisible();
    await stage.getByRole('textbox').fill('sam@example.com');
    await page.keyboard.press('Enter');
    await stage.getByRole('button', { name: /^Invite/ }).click();
    await expect(stage.getByText('sam@example.com')).toBeHidden();
  });
});

test.describe('Long lists', () => {
  test('table screen: sorting takes every page, not only the one on screen', async ({ page }) => {
    const stage = await open(page, 'table-screen');
    await stage.getByRole('button', { name: 'Next page' }).click();
    await stage.getByRole('button', { name: 'Spend' }).click();
    await expect(stage.getByText('1–7 of 148')).toBeVisible();
    const spend = async () =>
      (await stage.locator('tbody td[data-number]').allTextContents()).map((text) =>
        Number(text.replace(/\D/g, '')),
      );
    const low = await spend();
    await stage.getByRole('button', { name: 'Spend' }).click();
    const high = await spend();
    expect(Math.max(...low)).toBeLessThan(5000);
    expect(Math.min(...high)).toBeGreaterThan(48_200);
  });
  test('table screen: choose all takes the whole list, and a filter ends that', async ({
    page,
  }) => {
    const stage = await open(page, 'table-screen');
    await stage.getByRole('checkbox', { name: 'Choose all' }).click();
    await stage.getByRole('button', { name: 'Choose all 148' }).click();
    await expect(stage.getByText('148 chosen')).toBeVisible();
    await stage.getByRole('searchbox').fill('steel');
    await expect(stage.getByText('148 chosen')).toBeHidden();
    await stage.getByRole('searchbox').fill('');
    await expect(stage.getByText('7 chosen')).toBeVisible();
    await stage.getByRole('button', { name: 'Choose all 148' }).click();
    await stage.getByRole('button', { name: 'Ask for new prices' }).click();
    await expect(stage.getByText('Asked 148 suppliers')).toBeVisible();
  });
  test('table: Shift and a press choose the rows between, by mouse and keyboard', async ({
    page,
  }) => {
    const stage = await open(page, 'table-screen');
    const pick = (name: string) => stage.getByRole('checkbox', { name: `Choose ${name}` });
    await pick('Kestrel Supply').click();
    await pick('Pike & Sons').click({ modifiers: ['Shift'] });
    await expect(stage.getByText('6 chosen')).toBeVisible();
    await stage.getByRole('button', { name: 'Choose none' }).click();
    await pick('Harbor Tooling').press('Space');
    await pick('Hallam Industrial').press('Shift+Space');
    await expect(stage.getByText('3 chosen')).toBeVisible();
  });
  test('table screen: the drawer stands beside the list and goes to the next row', async ({
    page,
  }) => {
    const stage = await open(page, 'table-screen');
    await stage.getByRole('button', { name: 'Harbor Tooling', exact: true }).last().click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toHaveAccessibleName('Harbor Tooling');
    await expect(drawer.getByText('1 of 148')).toBeVisible();
    await drawer.getByRole('button', { name: 'Next' }).click();
    await expect(drawer).toHaveAccessibleName('Kestrel Supply');
    await expect(stage.locator('tr[aria-current]')).toContainText('Kestrel Supply');
    await stage.getByRole('button', { name: 'Hallam Industrial', exact: true }).click();
    await expect(drawer).toHaveAccessibleName('Hallam Industrial');
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });
  for (const width of [800, 1000, 1440])
    test(`table screen: at ${width} the page makes room for the drawer beside it`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/#table-screen/full');
      await page.getByRole('button', { name: 'Kestrel Supply', exact: true }).click();
      const drawer = page.getByRole('dialog');
      await expect(drawer).toBeVisible();
      const end = async (box: ReturnType<typeof page.locator>) => {
        const found = await box.boundingBox();
        return (found?.x ?? 0) + (found?.width ?? 0);
      };
      const start = (await drawer.boundingBox())?.x ?? 0;
      expect(await end(page.locator('.part-table'))).toBeLessThan(start);
      expect(await end(page.getByRole('toolbar'))).toBeLessThan(start);
    });
  test('table screen: all 148 stay chosen through pages and sorting, until one goes', async ({
    page,
  }) => {
    const stage = await open(page, 'table-screen');
    await stage.getByRole('checkbox', { name: 'Choose all' }).click();
    await stage.getByRole('button', { name: 'Choose all 148' }).press('Enter');
    await expect(stage.getByRole('button', { name: 'Choose none' })).toBeFocused();
    await stage.getByRole('button', { name: 'Next page' }).click();
    await expect(stage.getByText('148 chosen')).toBeVisible();
    await expect(stage.getByRole('checkbox', { name: 'Choose all' })).toBeChecked();
    await stage.getByRole('button', { name: 'Spend' }).click();
    await expect(stage.getByText('148 chosen')).toBeVisible();
    await stage.locator('tbody').getByRole('checkbox').first().click();
    await expect(stage.getByText('6 chosen')).toBeVisible();
  });
  test('table: choosing a page keeps the choice on the others', async ({ page }) => {
    const stage = await open(page, 'table-screen');
    await stage.getByRole('button', { name: 'Next page' }).click();
    await stage.getByRole('checkbox', { name: 'Choose all' }).click();
    await stage.getByRole('button', { name: 'Page before' }).click();
    await expect(stage.getByText('2 chosen')).toBeVisible();
  });
  test('table screen: the drawer goes on past the page, and a search closes it for good', async ({
    page,
  }) => {
    const stage = await open(page, 'table-screen');
    await stage.getByRole('button', { name: 'Quarry Steel', exact: true }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByRole('button', { name: 'Next' }).click();
    await expect(drawer.getByText('8 of 148')).toBeVisible();
    await expect(stage.getByText('8–14 of 148')).toBeVisible();
    await stage.getByRole('searchbox').focus();
    await page.keyboard.type('steel');
    await expect(drawer).toBeHidden();
    await expect(stage.getByRole('searchbox')).toHaveValue('steel');
    await expect(stage.getByRole('searchbox')).toBeFocused();
    await stage.getByRole('searchbox').fill('');
    await page.waitForTimeout(300);
    await expect(drawer).toBeHidden();
  });
  test('table: a near miss at a checkbox ticks it', async ({ page }) => {
    const stage = await open(page, 'table-screen');
    const cell = stage.locator('tbody .part-pick').nth(2);
    await cell.click({ position: { x: 26, y: 5 } });
    await expect(cell.getByRole('checkbox')).toBeChecked();
    await expect(page.getByRole('dialog')).toBeHidden();
  });
  test('drawer: the arrow at the end keeps the focus', async ({ page }) => {
    await open(page, 'drawer');
    await page.getByRole('button', { name: 'Order 4022' }).click();
    const next = page.getByRole('dialog').getByRole('button', { name: 'Next' });
    await next.press('Enter');
    await expect(page.getByRole('dialog').getByText('3 of 3')).toBeVisible();
    await expect(next).toBeDisabled();
    await expect(next).toBeFocused();
  });
  test('table: the dots of a row hold its actions', async ({ page }) => {
    const stage = await open(page, 'table-screen');
    await stage.getByRole('button', { name: 'More for Kestrel Supply' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Ask for new prices' }).click();
    await expect(stage.getByText('Asked Kestrel Supply')).toBeVisible();
  });
  test('filter bar: one filter takes several values', async ({ page }) => {
    const stage = await open(page, 'filter-bar');
    const used = stage.getByRole('button', { name: /^State/ });
    await expect(used).toHaveText('State Late, Sent');
    await used.click();
    await page.getByRole('menuitemcheckbox', { name: /Late/ }).click();
    await page.getByRole('menuitemcheckbox', { name: /Sent/ }).click();
    await expect(used).toHaveText('State Any');
    await page.keyboard.press('Escape');
    await expect(used).toBeHidden();
    await expect(stage.getByRole('button', { name: 'Filter', exact: true })).toBeFocused();
  });
  test('pagination: the person chooses how many rows a page has', async ({ page }) => {
    const stage = await open(page, 'pagination');
    await stage.getByRole('button', { name: /50 per page/ }).click();
    await page.getByRole('menuitem', { name: /100/ }).click();
    await expect(stage.getByText('1–100 of 2,148')).toBeVisible();
  });
  test('bulk bar: more than three actions go behind the dots', async ({ page }) => {
    const stage = await open(page, 'bulk-bar');
    await expect(stage.getByRole('button', { name: 'Archive' })).toBeHidden();
    await stage.getByRole('button', { name: 'More' }).click();
    await expect(page.getByRole('menuitem', { name: 'Archive' })).toBeVisible();
    await page.keyboard.press('Escape');
    await stage.getByRole('button', { name: 'Choose all 148' }).click();
    await expect(stage.getByText('148 chosen')).toBeVisible();
  });
  test('view options: a column goes and comes back, and rows get lower', async ({ page }) => {
    const stage = await open(page, 'view-options');
    const city = stage.getByRole('columnheader', { name: 'City' });
    await expect(city).toBeHidden();
    const row = stage.locator('tbody tr').first();
    const before = (await row.boundingBox())?.height ?? 0;
    await stage.getByRole('button', { name: 'View' }).click();
    const view = page.getByRole('dialog', { name: 'View' });
    await expect(view.getByRole('checkbox', { name: 'Order' })).toBeDisabled();
    await view.getByRole('checkbox', { name: 'City' }).focus();
    await page.keyboard.press('Space');
    await expect(city).toBeVisible();
    await view.getByText('Low rows').click();
    await expect.poll(async () => (await row.boundingBox())?.height ?? 0).toBeLessThan(before);
  });
  test('bulk result: only the failed ones are tried again', async ({ page }) => {
    const stage = await open(page, 'bulk-result');
    await expect(stage.getByRole('status').first()).toHaveText('38 orders sent, 2 not');
    await stage.getByRole('button', { name: 'Try 2 again' }).click();
    await expect(stage.getByRole('status').first()).toHaveText('39 orders sent, 1 not');
    await expect(stage.getByText('Order 4027')).toBeHidden();
    await stage.getByRole('button', { name: 'Dismiss' }).click();
    await expect(stage.getByRole('region', { name: 'Result' })).toBeHidden();
  });
  test('time ago: it counts on, and has the full time', async ({ page }) => {
    await page.clock.install();
    const stage = await open(page, 'time-ago');
    const time = stage.locator('time').first();
    await expect(time).toContainText('5 minutes ago');
    await expect(time).toHaveAttribute('datetime', /T/);
    await expect(stage.locator('time').last()).not.toContainText('ago');
    await page.clock.runFor(120_000);
    await expect(time).toContainText('7 minutes ago');
    await time.getByRole('button').press('Enter');
    await expect(time).toHaveText(/^\w+ \d+, \d{4}/);
  });
});

test.describe('Dense forms', () => {
  test('form problems: a try moves the focus to the list, and a line to its field', async ({
    page,
  }) => {
    const stage = await open(page, 'form-problems');
    const send = stage.getByRole('button', { name: 'Add supplier' });
    await send.click();
    const list = stage.getByRole('group', { name: 'Problems' });
    await expect(list).toBeFocused();
    await expect(list).toContainText('3 fields need a change');
    await list.getByRole('button', { name: 'Choose when you pay' }).click();
    await expect(stage.getByRole('combobox', { name: 'Payment' })).toBeFocused();
    await list.getByRole('button', { name: 'Enter the name of the supplier' }).click();
    await expect(stage.getByLabel('Supplier', { exact: true })).toBeFocused();
    await page.keyboard.type('Harbor');
    await expect(list).toContainText('2 fields need a change');
    await expect(stage.getByLabel('Supplier', { exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(list).toBeFocused();
  });
  test('save bar: it counts, discards, saves and guards the tab', async ({ page }) => {
    const stage = await open(page, 'save-bar');
    const bar = stage.getByRole('group', { name: 'Changes not saved' });
    const isGuarded = () =>
      page.evaluate(() => !dispatchEvent(new Event('beforeunload', { cancelable: true })));
    await expect(bar).toContainText('1 change not saved');
    expect(await isGuarded()).toBe(true);
    await stage.getByLabel('Name', { exact: true }).fill('Harbor');
    await expect(bar).toContainText('2 changes not saved');
    await bar.getByRole('button', { name: 'Discard' }).click();
    await expect(bar).toBeHidden();
    await expect(stage.getByLabel('City')).toHaveValue('Dayton');
    expect(await isGuarded()).toBe(false);
    await stage.getByLabel('City').fill('Reno');
    await bar.getByRole('button', { name: 'Save' }).click();
    await expect(bar).toBeHidden();
    await expect(stage.getByLabel('City')).toHaveValue('Reno');
  });
  test('agent field: the mark goes away with the first key, and Undo empties it', async ({
    page,
  }) => {
    const stage = await open(page, 'agent-field');
    await stage.getByRole('button', { name: 'From page 1 of the invoice' }).click();
    await expect(stage.getByText('Page 1: Invoice number INV-2207')).toBeVisible();
    await expect(stage.getByText('Check this.')).toBeVisible();
    await stage.getByLabel('Total').press('End');
    await page.keyboard.type('5');
    await expect(stage.getByText('Check this.')).toBeHidden();
    await stage.getByRole('button', { name: 'Undo' }).click();
    await expect(stage.getByLabel('Invoice number')).toHaveValue('');
    await expect(stage.getByLabel('Invoice number')).toBeFocused();
    await expect(stage.getByRole('button', { name: 'Undo' })).toBeHidden();
  });
  test('agent table: the reason opens with the keyboard', async ({ page }) => {
    const stage = await open(page, 'agent-table');
    await stage
      .getByRole('button', { name: /Why\?$/ })
      .first()
      .focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Why' })).toBeVisible();
  });
  test('confirm dialog: a wrong name deletes nothing', async ({ page }) => {
    await open(page, 'confirm-dialog');
    await page.getByRole('button', { name: 'Delete workspace' }).click();
    const dialog = page.getByRole('alertdialog');
    await dialog.getByRole('textbox').fill('Harbor');
    await dialog.getByRole('button', { name: 'Delete workspace' }).click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await dialog.getByRole('textbox').fill('Harbor Tooling');
    await dialog.getByRole('button', { name: 'Delete workspace' }).click();
    await expect(dialog).toBeHidden();
  });
  test('text field: a read-only value can be reached and not changed', async ({ page }) => {
    await open(page, 'text-field');
    const field = page.getByLabel('Account number');
    await field.focus();
    await expect(field).toBeFocused();
    await page.keyboard.type('9');
    await expect(field).toHaveValue('NL-20871');
  });
  test('multi select: one press clears all', async ({ page }) => {
    const stage = await open(page, 'multi-select');
    await stage.getByRole('button', { name: 'Clear all' }).click();
    await expect(stage.getByText('Dayton')).toBeHidden();
    await expect(stage.getByRole('button', { name: 'Clear all' })).toBeHidden();
  });
  test('progress bar: when it stops, it stays and says why', async ({ page }) => {
    await open(page, 'progress-bar');
    await expect(page.getByText('The connection was lost. 42 are safe.')).toBeVisible();
    await expect(page.getByRole('progressbar').last()).toHaveAttribute('aria-valuenow', '42');
  });
});

test.describe('An app for customers', () => {
  test('view tabs: a new view holds the filters, and can be deleted', async ({ page }) => {
    const stage = await open(page, 'view-tabs');
    await stage.getByRole('button', { name: 'Save as' }).click();
    const box = page.getByRole('dialog', { name: 'Save as a new view' });
    await box.getByLabel('Name').fill('late');
    await page.keyboard.press('Enter');
    await expect(box.getByRole('alert')).toHaveText('You have a view with that name.');
    await box.getByLabel('Name').fill('Late in Dayton');
    await page.keyboard.press('Enter');
    const made = stage.getByRole('button', { name: 'Late in Dayton', exact: true });
    await expect(made).toHaveAttribute('aria-pressed', 'true');
    await expect(stage.getByRole('button', { name: 'Save as' })).toBeHidden();
    await stage.getByRole('button', { name: 'All orders' }).click();
    await expect(stage.getByRole('button', { name: /^Options/ })).toBeHidden();
    await made.click();
    await expect(stage.getByRole('button', { name: 'State Late' })).toBeVisible();
    await stage.getByRole('button', { name: /^Options/ }).click();
    await page.getByRole('menuitem', { name: 'Delete view' }).click();
    await expect(made).toBeHidden();
    await expect(stage.getByRole('button', { name: 'All orders' })).toBeFocused();
  });
  test('condition builder: a new field resets its row, and the focus stays near', async ({
    page,
  }) => {
    const stage = await open(page, 'condition-builder');
    await stage.getByRole('combobox', { name: 'Field of condition 2' }).click();
    await page.getByRole('option', { name: 'Supplier' }).click();
    await expect(stage.getByRole('combobox', { name: 'Test of condition 2' })).toHaveText(
      'contains',
    );
    await expect(stage.getByRole('textbox', { name: 'Value of condition 2' })).toHaveValue('');
    await stage.getByRole('button', { name: 'Add condition' }).press('Enter');
    await expect(stage.getByRole('combobox', { name: 'Field of condition 3' })).toBeFocused();
    await stage.getByRole('combobox', { name: 'Join the conditions with' }).click();
    await page.getByRole('option', { name: 'or', exact: true }).click();
    await expect(stage.getByRole('listitem').last()).toContainText('or');
    await stage.getByRole('button', { name: 'Remove condition 1' }).press('Enter');
    await expect(stage.getByRole('listitem')).toHaveCount(2);
    await expect(stage.getByRole('button', { name: 'Add condition' })).toBeFocused();
  });
  test('automation: reaching others always asks, and an empty step cannot start', async ({
    page,
  }) => {
    const stage = await open(page, 'automation');
    const asks = stage.getByRole('checkbox', { name: 'Ask me first' });
    await expect(asks.nth(0)).toBeEnabled();
    await expect(asks.nth(1)).toBeDisabled();
    await expect(asks.nth(1)).toBeChecked();
    await stage.getByRole('button', { name: 'Add step' }).press('Enter');
    const step = stage.getByRole('combobox', { name: 'Step 3' });
    await expect(step).toBeFocused();
    await expect(asks.nth(2)).toBeChecked();
    await expect(stage.getByRole('button', { name: 'Turn on' })).toBeDisabled();
    await step.click();
    await page.getByRole('option', { name: 'Write a note on the order' }).click();
    await stage.getByRole('button', { name: 'Turn on' }).click();
    await expect(stage.getByText('It is on.')).toBeVisible();
  });
  test('line items: the keyboard adds lines, the total follows, Undo brings one back', async ({
    page,
  }) => {
    const stage = await open(page, 'line-items');
    await stage.getByLabel('Item of line 1').press('Enter');
    await expect(stage.getByLabel('Item of line 2')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(stage.getByLabel('Item of line 3')).toBeFocused();
    await page.keyboard.type('Coolant');
    await stage.getByLabel('Price of Coolant').fill('100');
    await page.keyboard.press('Tab');
    await expect(stage.getByText('$1,855.38')).toBeVisible();
    await stage.getByRole('button', { name: 'Remove Winter gloves' }).click();
    await expect(stage.getByText('$1,733.40')).toBeVisible();
    await stage.getByRole('button', { name: 'Undo' }).click();
    await expect(stage.getByLabel('Item of line 2')).toHaveValue('Winter gloves');
    await expect(stage.getByLabel('Item of line 2')).toBeFocused();
  });
  test('account menu: switches the workspace', async ({ page }) => {
    const stage = await open(page, 'account-menu');
    await stage.getByRole('button', { name: /Dana Reyes/ }).press('Enter');
    await page.getByRole('menuitem', { name: 'Kestrel Supply' }).click();
    await expect(stage.getByRole('button', { name: /Kestrel Supply/ })).toBeVisible();
  });
  test('getting started: the next step opens, any step can come first', async ({ page }) => {
    const stage = await open(page, 'getting-started');
    await expect(stage.getByText('1 of 3 done')).toBeVisible();
    await stage.getByRole('button', { name: 'Invite your team' }).click();
    await stage.getByRole('button', { name: 'Invite people' }).click();
    await stage.getByRole('button', { name: 'Choose a file' }).click();
    await expect(stage.getByRole('heading', { name: 'All set' })).toBeVisible();
    await stage.getByRole('button', { name: 'Put away' }).click();
    await expect(stage.getByRole('button', { name: 'Show the first steps' })).toBeVisible();
  });
  test('plan cards: the amount shows before the plan changes', async ({ page }) => {
    const stage = await open(page, 'plan-cards');
    await stage.getByRole('button', { name: 'Choose Company' }).click();
    const box = page.getByRole('alertdialog', { name: 'Change to Company?' });
    await expect(box).toContainText('$900 a month');
    await box.getByRole('button', { name: 'Cancel' }).click();
    await expect(stage.locator('[aria-current]')).toContainText('Team');
    await stage.getByRole('button', { name: 'Choose Company' }).click();
    await box.getByRole('button', { name: 'Change to Company' }).click();
    await expect(stage.locator('[aria-current]')).toContainText('Company');
  });
  test('access keys: the whole key shows one time', async ({ page }) => {
    const stage = await open(page, 'access-keys');
    await stage.getByLabel('Name of a new key').fill('Price check');
    await page.keyboard.press('Enter');
    await expect(stage.getByText('example_not_a_real_key_52be')).toBeVisible();
    await stage.getByRole('button', { name: 'It is in a safe place' }).click();
    await expect(stage.getByText('example_not_a_real_key_52be')).toBeHidden();
    await expect(stage.getByText('…52be')).toBeVisible();
    await stage.getByRole('button', { name: 'Revoke Old report' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Revoke' }).click();
    await expect(stage.getByText('Old report')).toBeHidden();
  });
  test('connection list: one that stopped connects again, and another goes', async ({ page }) => {
    const stage = await open(page, 'connection-list');
    await expect(stage.getByText('The password changed on Jan 12.')).toBeVisible();
    await stage.getByRole('button', { name: 'Connect Accounting again' }).click();
    await expect(stage.getByText('Stopped')).toBeHidden();
    await stage.getByRole('button', { name: 'Disconnect Company mail' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Disconnect' }).click();
    await expect(stage.getByRole('button', { name: 'Connect Company mail' })).toBeVisible();
  });
  test('document view: a value turns to its page and its place', async ({ page }) => {
    const stage = await open(page, 'document-view');
    await stage.getByRole('button', { name: 'Total: $1,556' }).click();
    await expect(stage.getByText('2 of 2')).toBeVisible();
    const spot = stage.getByRole('region', { name: 'Page' }).getByRole('button');
    await expect(spot).toHaveAttribute('aria-pressed', 'true');
    await stage.getByRole('button', { name: 'Larger' }).click();
    await stage.getByRole('button', { name: 'Larger' }).click();
    await expect(stage.getByText('200%')).toBeVisible();
    await expect(spot).toBeInViewport();
    await stage.getByRole('button', { name: 'Page before' }).press('Enter');
    await expect(stage.getByText('1 of 2')).toBeVisible();
    await expect(stage.getByRole('button', { name: 'Page before' })).toBeFocused();
  });
  test('month view: a full day opens, and the month turns', async ({ page }) => {
    const stage = await open(page, 'month-view');
    await stage.getByRole('button', { name: '2 more' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Gloves arrive' }).click();
    await expect(stage.getByText('Open: Gloves arrive')).toBeVisible();
    await page.keyboard.press('Escape');
    await stage.getByRole('button', { name: 'Next month' }).click();
    await expect(stage.getByRole('heading', { name: 'February' })).toBeVisible();
    await expect(stage.getByText('Nothing this month.')).toBeVisible();
    await stage.getByRole('button', { name: 'Today' }).click();
    await expect(stage.getByText('Coolant is late')).toBeVisible();
  });
  test('month view: narrow, it lists only the days with something on them', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const stage = await open(page, 'month-view');
    await expect(stage.getByRole('cell')).toHaveCount(3);
    await expect(stage.getByText('Thursday, Jan 14')).toBeVisible();
  });
  test('sort list: moves by keyboard and by drag', async ({ page }) => {
    const stage = await open(page, 'sort-list');
    const rows = stage.getByRole('listitem');
    await stage.getByRole('button', { name: /^Move Harbor/ }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(rows.nth(1)).toContainText('Harbor');
    await expect(stage.getByRole('button', { name: /^Move Harbor/ })).toBeFocused();
    await expect(stage.getByText('Harbor Tooling is now 2 of 4.')).toBeAttached();
    await page.waitForTimeout(700);
    const grip = await stage.getByRole('button', { name: /^Move Pike/ }).boundingBox();
    const top = await rows.first().boundingBox();
    if (!grip || !top) throw new Error('not drawn');
    await page.mouse.move(grip.x + 10, grip.y + 10);
    await page.mouse.down();
    await page.mouse.move(grip.x + 10, top.y + 10, { steps: 12 });
    await page.mouse.up();
    await expect(rows.first()).toContainText('Pike');
    await page.waitForTimeout(700);
    await expect(rows.first()).toContainText('Pike');
  });
  test('sort list: it goes back when saving fails, and says why', async ({ page }) => {
    await page.goto('/test/states.html?state=sort-flaky');
    await page.getByRole('button', { name: /^Move Supplier a/ }).press('ArrowDown');
    await expect(page.getByText('The list is locked.')).toBeVisible();
    await expect(page.getByRole('listitem').first()).toContainText('Supplier a');
  });
  test('split view: the line moves by keyboard and by drag, within its limits', async ({
    page,
  }) => {
    const stage = await open(page, 'split-view');
    const line = stage.getByRole('separator');
    await line.press('ArrowRight');
    await expect(line).toHaveAttribute('aria-valuenow', '50');
    const box = await line.boundingBox();
    if (!box) throw new Error('not drawn');
    await page.mouse.move(box.x + 12, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(0, box.y + 40, { steps: 5 });
    await page.mouse.up();
    await expect(line).toHaveAttribute('aria-valuenow', '25');
    await line.press('Enter');
    await expect(line).toHaveAttribute('aria-valuenow', '45');
  });
  test('form screen: shows what is missing, keeps typed text, then sends', async ({ page }) => {
    const stage = await open(page, 'form-screen');
    await stage.getByRole('button', { name: 'Create order' }).click();
    await expect(stage.getByRole('group', { name: 'Problems' })).toBeFocused();
    await stage.getByRole('button', { name: 'Enter where it goes' }).click();
    await page.keyboard.type('Dock 4');
    await stage.getByRole('button', { name: 'Back' }).click();
    const box = page.getByRole('alertdialog', { name: 'Leave this order?' });
    await box.getByRole('button', { name: 'Cancel' }).click();
    await expect(stage.getByLabel('Deliver to')).toHaveValue('Dock 4');
    await stage.getByRole('combobox', { name: 'Supplier' }).click();
    await page.getByRole('option', { name: 'Kestrel Supply' }).click();
    await stage.getByLabel('Item of line 1').press('Enter');
    await expect(stage.getByLabel('Item of line 2')).toBeFocused();
    await stage.getByRole('button', { name: 'Create order' }).click();
    await expect(stage.getByText('The order for Kestrel Supply is made.')).toBeVisible();
  });
  test('people screen: invites, sends again, and changes a role', async ({ page }) => {
    const stage = await open(page, 'people-screen');
    await stage.getByRole('button', { name: 'Send again to kim@example.com' }).click();
    await expect(stage.getByText('Sent again')).toBeVisible();
    await stage.getByRole('button', { name: 'Cancel for kim@example.com' }).click();
    await expect(stage.getByText('Waiting for an answer')).toBeHidden();
    await stage.getByRole('button', { name: 'Lee Park: Can look' }).click();
    await page.getByRole('menuitem', { name: 'Can approve' }).click();
    await expect(stage.getByRole('button', { name: 'Lee Park: Can approve' })).toBeVisible();
    await stage.getByRole('textbox').first().fill('ana@example.com,');
    await stage.getByRole('button', { name: /^Invite/ }).click();
    await expect(stage.getByText('Asked just now')).toBeVisible();
  });
  test('billing screen: a bill can be downloaded', async ({ page }) => {
    const stage = await open(page, 'billing-screen');
    await expect(stage.getByText('1,840 of 2,000 runs')).toBeVisible();
    await stage.getByRole('button', { name: 'Download the bill of Dec 1, 2026' }).click();
    await expect(stage.getByText('The bill is in your downloads.')).toBeVisible();
  });
  test('reset password: it never says who has an account, and waits to send again', async ({
    page,
  }) => {
    await page.clock.install();
    const stage = await open(page, 'reset-password');
    await stage.getByLabel('Email').fill('dana@example.com');
    await page.keyboard.press('Enter');
    await page.clock.runFor(600);
    await expect(stage.getByText('If dana@example.com has an account')).toBeVisible();
    await expect(stage.getByRole('button', { name: /Send again in/ })).toBeDisabled();
    for (let at = 0; at < 31; at += 1) await page.clock.runFor(1000);
    await expect(stage.getByRole('button', { name: 'Send again', exact: true })).toBeEnabled();
  });
  test('reset password: the new one must fit the rules', async ({ page }) => {
    await open(page, 'reset-password');
    const second = page.locator('.stage').nth(1);
    await second.getByLabel('New password').fill('short');
    await page.keyboard.press('Enter');
    await expect(second.getByText('It does not fit the rules yet.')).toBeVisible();
    await second.getByLabel('New password').fill('a long one that fits');
    await page.keyboard.press('Enter');
    await expect(second.getByRole('heading', { name: 'Your password is new' })).toBeVisible();
  });
  test('bulk bar: Choose none leaves the focus in the table', async ({ page }) => {
    const stage = await open(page, 'table-screen');
    await stage.getByRole('button', { name: 'Choose none' }).press('Enter');
    await expect(stage.getByRole('region', { name: 'Suppliers' })).toBeFocused();
  });
  test('sort list: two quick moves both count', async ({ page }) => {
    const stage = await open(page, 'sort-list');
    await stage.getByRole('button', { name: /^Move Harbor/ }).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(1500);
    await expect(stage.getByRole('listitem').nth(2)).toContainText('Harbor');
  });
  test('sort list: Escape puts a held row back', async ({ page }) => {
    const stage = await open(page, 'sort-list');
    const grip = await stage.getByRole('button', { name: /^Move Harbor/ }).boundingBox();
    if (!grip) throw new Error('not drawn');
    await page.mouse.move(grip.x + 10, grip.y + 10);
    await page.mouse.down();
    await page.mouse.move(grip.x + 10, grip.y + 110, { steps: 6 });
    await expect(stage.getByRole('listitem').first()).not.toContainText('Harbor');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await page.waitForTimeout(700);
    await expect(stage.getByRole('listitem').first()).toContainText('Harbor');
  });
  test('line items: Undo never makes two lines that act as one', async ({ page }) => {
    const stage = await open(page, 'line-items');
    await stage.getByRole('button', { name: 'Remove Winter gloves' }).click();
    await stage.getByRole('button', { name: 'Add line' }).click();
    await stage.getByRole('button', { name: 'Undo' }).click();
    await stage.getByLabel('Item of line 2').fill('Coolant');
    await expect(stage.getByLabel('Item of line 3')).toHaveValue('');
  });
  test('form screen: Cancel asks for any change, and a sent form forgets the old one', async ({
    page,
  }) => {
    const stage = await open(page, 'form-screen');
    await stage.getByLabel('Price of line 1').fill('99');
    await stage.getByRole('button', { name: 'Cancel' }).click();
    const box = page.getByRole('alertdialog');
    await box.getByRole('button', { name: 'Cancel' }).click();
    await stage.getByRole('button', { name: 'Add line' }).click();
    await stage.getByRole('button', { name: 'Remove line 1' }).click();
    await expect(stage.getByRole('button', { name: 'Undo' })).toBeVisible();
    await stage.getByRole('combobox', { name: 'Supplier' }).click();
    await page.getByRole('option', { name: 'Kestrel Supply' }).click();
    await stage.getByLabel('Deliver to').fill('Dock 4');
    await stage.getByRole('button', { name: 'Create order' }).click();
    await expect(stage.locator('section[inert]')).toHaveCount(3);
    await expect(stage.getByText('The order for Kestrel Supply is made.')).toBeVisible();
    await expect(stage.locator('section[inert]')).toHaveCount(0);
    await expect(stage.getByRole('button', { name: 'Undo' })).toBeHidden();
  });
  test('document view: the same value goes back to its page', async ({ page }) => {
    const stage = await open(page, 'document-view');
    const total = stage.getByRole('button', { name: 'Total: $1,556' }).first();
    await total.click();
    await stage.getByRole('button', { name: 'Page before' }).click();
    await total.click();
    await expect(stage.getByText('2 of 2')).toBeVisible();
  });
  test('view tabs: a press outside keeps the typed name, and a deleted view comes back', async ({
    page,
  }) => {
    const stage = await open(page, 'view-tabs');
    await stage.getByRole('button', { name: 'Save as' }).click();
    const name = page.getByRole('dialog').getByLabel('Name');
    await name.pressSequentially('Mine');
    await page.mouse.click(5, 500);
    await page.waitForTimeout(300);
    await expect(name).toHaveValue('Mine');
    await page.keyboard.press('Escape');
    await stage.getByRole('button', { name: /^Options/ }).click();
    await page.getByRole('menuitem', { name: 'Delete view' }).click();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(stage.getByRole('button', { name: 'Dayton this week' })).toBeVisible();
  });
  test('view options: a press outside closes them after a choice', async ({ page }) => {
    const stage = await open(page, 'view-options');
    await stage.getByRole('button', { name: 'View' }).click();
    await page.getByRole('checkbox', { name: 'City' }).click();
    await page.mouse.click(5, 500);
    await expect(page.getByRole('dialog', { name: 'View' })).toBeHidden();
  });
  for (const [id, name, more] of [
    ['access-keys', 'Revoke Old report', 'Revoke'],
    ['plan-cards', 'Choose Company', 'Change to Company'],
    ['connection-list', 'Connect Accounting again', ''],
    ['getting-started', 'Choose a file', ''],
    ['agent-table', /^Put back/, ''],
    ['reset-password', 'Back to sign in', ''],
  ] as const) {
    test(`${id}: the focus stays in the part when its button goes`, async ({ page }) => {
      const stage = await open(page, id);
      if (id === 'reset-password') {
        await stage.getByLabel('Email').fill('dana@example.com');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
      } else {
        await stage.getByRole('button', { name }).first().press('Enter');
      }
      if (more) {
        // A second press within 400 ms counts as a slip.
        await page.waitForTimeout(450);
        await page.getByRole('alertdialog').getByRole('button', { name: more }).press('Enter');
        await expect(page.getByRole('alertdialog')).toBeHidden();
      }
      await page.waitForTimeout(900);
      expect(await stage.evaluate((box) => box.contains(document.activeElement))).toBe(true);
    });
  }
  test('picture card: a press anywhere opens it, and its button does its own thing', async ({
    page,
  }) => {
    const stage = await open(page, 'picture-card');
    await stage.locator('.part-picture').click({ position: { x: 30, y: 150 }, force: true });
    await expect(stage.getByRole('status')).toHaveText('Oat loaf is open');
    await stage.getByRole('button', { name: 'Oat loaf' }).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('status')).toHaveText('Oat loaf is in the order');
  });
  test('card grid: a filter leaves its cards, also in the viewer, and nothing found has a way back', async ({
    page,
  }) => {
    const stage = await open(page, 'card-grid');
    const cards = stage.getByRole('list', { name: 'The bakery' }).getByRole('listitem');
    await stage.getByRole('radio', { name: 'Cakes' }).click();
    await expect(cards).toHaveCount(2);
    await stage.getByRole('button', { name: 'Lemon slice' }).press('Enter');
    await expect(
      page.getByRole('dialog', { name: 'Lemon slice' }).getByText('2 of 2'),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await stage.getByRole('searchbox').fill('oat');
    await stage.getByRole('button', { name: 'Show all' }).click();
    await expect(cards).toHaveCount(6);
  });
  test('picture viewer: arrows, zoom and Escape by keyboard, and the focus goes back', async ({
    page,
  }) => {
    const stage = await open(page, 'picture-viewer');
    const card = stage.getByRole('button', { name: 'Berry tart' });
    await card.focus();
    await page.keyboard.press('Enter');
    const viewer = page.getByRole('dialog');
    await page.keyboard.press('ArrowLeft');
    await expect(viewer.getByRole('heading')).toHaveText('Berry tart');
    await page.keyboard.press('ArrowRight');
    await expect(viewer.getByRole('heading')).toHaveText('Lemon slice');
    const picture = viewer.getByRole('img', { name: 'Lemon slice' });
    const width = async () => (await picture.boundingBox())!.width;
    const fits = await width();
    await page.keyboard.press('Enter');
    await expect(viewer.getByRole('button', { name: 'Zoom out' })).toBeFocused();
    expect(await width()).toBeCloseTo(fits * 2, 0);
    await page.keyboard.press('Escape');
    expect(await width()).toBeCloseTo(fits, 0);
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(card).toBeFocused();
  });
});
