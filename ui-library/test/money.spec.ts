import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string, at = 0) => {
  await page.goto(`/#${id}`);
  return page.locator('.stage').nth(at);
};

test.describe('Invoices', () => {
  test('the paper counts two tax rates, a discount and a part paid', async ({ page }) => {
    const stage = await open(page, 'invoice-document');
    await expect(stage.getByText('−$545.50')).toBeVisible();
    await expect(stage.getByText(/VAT 9% on \$1,624\.50/)).toBeVisible();
    await expect(stage.locator('.part-inv-owed')).toContainText('$8,258.71');
  });
  test('the paper fits a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#invoice-document/full');
    await expect(page.getByText(/62\.5 h × \$120\.00/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });
  test('lines: tax per line, a saved item, a decimal quantity and the arrow keys', async ({
    page,
  }) => {
    const stage = await open(page, 'line-items', 1);
    await stage.getByRole('combobox', { name: 'Add a saved item' }).click();
    await page.getByRole('option', { name: /Retainer/ }).click();
    await expect(stage.getByLabel('Item of line 3')).toHaveValue('Retainer, one month');
    await stage.getByLabel('Quantity of Design work').fill('8.25');
    await stage.getByLabel('Quantity of Design work').press('Tab');
    await expect(stage.getByText('$990.00')).toBeVisible();
    await stage.getByRole('button', { name: /Move Design work, line 1 of 3/ }).press('ArrowDown');
    await expect(stage.getByLabel('Item of line 2')).toHaveValue('Design work');
    await expect(
      stage.getByRole('button', { name: /Move Design work, line 2 of 3/ }),
    ).toBeFocused();
  });
  test('lines: a drag changes the order', async ({ page }) => {
    const stage = await open(page, 'line-items', 1);
    const grip = stage.getByRole('button', { name: /Move Design work/ });
    await grip.scrollIntoViewIfNeeded();
    const box = (await grip.boundingBox())!;
    await page.mouse.move(box.x + 5, box.y + 5);
    await page.mouse.down();
    await page.mouse.move(box.x + 5, box.y + 80, { steps: 5 });
    await page.mouse.up();
    await expect(stage.getByLabel('Item of line 2')).toHaveValue('Design work');
  });
  test('record payment and refund dialogs close on Escape', async ({ page }) => {
    for (const id of ['record-payment', 'refund-dialog']) {
      const stage = await open(page, id);
      await stage.getByRole('button').press('Enter');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
    }
  });
});

const fill = async (page: Page, number: string) => {
  await page.getByLabel('Card number').first().pressSequentially(number);
  await page.keyboard.type('1233');
  await page.keyboard.type('123');
};

test.describe('Paying', () => {
  test('the card groups its digits, names its brand and moves on', async ({ page }) => {
    const stage = await open(page, 'card-field');
    await fill(page, '4242424242424242');
    await expect(stage.getByLabel('Card number')).toHaveValue('4242 4242 4242 4242');
    await expect(stage.getByText('Visa')).toBeVisible();
    await expect(stage.getByLabel('Expiry date, month and year')).toHaveValue('12 / 33');
    await expect(stage.getByLabel('Security code')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('status')).toHaveText('The card is fine.');
    await stage.getByLabel('Card number').fill('4242424242424241');
    await stage.getByRole('button', { name: 'Save card' }).click();
    await expect(stage.getByRole('alert')).toHaveText('Check the card number. One digit is wrong.');
  });
});

test.describe('Money and plans', () => {
  test('overview: age groups, customers and a reminder', async ({ page }) => {
    const stage = await open(page, 'money-overview');
    await expect(stage.getByText('$18,460')).toBeVisible();
    await stage.getByRole('button', { name: /Over 60 days/ }).press('Enter');
    await expect(stage.getByText('Listing older')).toBeVisible();
    await stage.getByRole('button', { name: 'Remind Osei Family Bakery' }).click();
    await expect(stage.getByText('Reminder sent')).toBeVisible();
  });
  test('usage rows share their columns', async ({ page }) => {
    const stage = await open(page, 'usage-list');
    const lefts = await stage
      .getByRole('meter')
      .evaluateAll((bars) => bars.map((bar) => Math.round(bar.getBoundingClientRect().x)));
    expect(new Set(lefts).size).toBe(1);
  });
  test('change plan: today’s charge before the confirm', async ({ page }) => {
    const stage = await open(page, 'change-plan');
    await stage.getByRole('radio', { name: /Company/ }).click();
    await stage.getByRole('button', { name: 'Pay $210.00 and change' }).click();
    await expect(stage.getByRole('status')).toContainText('Company with 12 seats');
  });
  test('cancel plan: what stops, a pause, and a plain cancel', async ({ page }) => {
    const stage = await open(page, 'cancel-plan');
    await expect(stage.getByRole('region', { name: 'What stops' })).toContainText('23 open');
    await stage.getByRole('button', { name: 'Cancel plan' }).press('Enter');
    await expect(stage.getByRole('status')).toContainText('Nothing more is charged');
  });
  test('reminders: edit with a preview, switch off, delete and undo', async ({ page }) => {
    const stage = await open(page, 'reminder-rules');
    await stage.getByRole('button', { name: 'Edit the reminder 7 days after' }).click();
    await stage.getByLabel('Subject').fill('Late: {number}');
    await expect(stage.getByRole('region', { name: 'Preview' })).toContainText(
      'Late: INV-2027-009',
    );
    await stage.getByRole('button', { name: 'Save reminder' }).click();
    await stage.getByRole('switch', { name: 'Send 3 days before' }).press('Space');
    await expect(stage.getByRole('switch', { name: 'Send 3 days before' })).not.toBeChecked();
    await stage.getByRole('button', { name: 'Edit the reminder 7 days after' }).click();
    await stage.getByRole('button', { name: 'Delete' }).click();
    await stage.getByRole('button', { name: 'Undo' }).click();
    await expect(stage.getByText('Late: INV-2027-009')).toBeVisible();
  });
});

test.describe('Administration', () => {
  test('audit log: search, open an entry, export what shows', async ({ page }) => {
    const stage = await open(page, 'audit-log');
    await stage.getByRole('searchbox', { name: 'Search the log' }).fill('refunded');
    await stage.getByRole('button', { name: 'Export' }).click();
    await expect(stage.getByText('Exported 1 entries')).toBeVisible();
    await stage.getByRole('button', { name: /refunded a payment/ }).press('Enter');
    await expect(page.getByRole('dialog')).toContainText('$480.00');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
  test('webhooks: retry, and a secret that shows once', async ({ page }) => {
    const stage = await open(page, 'webhooks');
    await stage.getByRole('button', { name: /Send invoice\.paid .* again/ }).click();
    await expect(stage.getByText('1 failed')).toBeHidden();
    await stage.getByRole('button', { name: 'Add endpoint' }).click();
    const box = page.getByRole('dialog');
    await box.getByRole('button', { name: 'Add endpoint' }).click();
    await expect(box.getByText('Choose at least one event.')).toBeVisible();
    await box.getByLabel('Address').fill('https://example.com/in');
    await box.getByRole('checkbox', { name: 'invoice.paid' }).click();
    await box.getByRole('button', { name: 'Add endpoint' }).click();
    await expect(stage.getByText('example_signing_secret_7f31c9')).toBeVisible();
    await stage.getByRole('button', { name: 'I saved it' }).click();
    await expect(stage.getByText('example_signing_secret_7f31c9')).toBeHidden();
  });
  test('workspace switcher: arrows and Enter', async ({ page }) => {
    const stage = await open(page, 'workspace-switcher');
    await stage.getByRole('button', { name: /Workspace: Meridian/ }).press('Enter');
    await page.getByRole('button', { name: /Osei Family Bakery/ }).focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('button', { name: /Workspace: Osei/ })).toBeVisible();
  });
});
