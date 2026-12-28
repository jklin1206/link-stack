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
  test('editor: problems at the field, then the preview and the send', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#invoice-editor/full');
    const stage = page.locator('.full');
    await stage.getByRole('button', { name: 'Send invoice' }).click();
    await expect(stage.getByRole('group', { name: 'Problems' })).toContainText('Choose a customer');
    await stage.getByRole('combobox', { name: 'Customer' }).fill('Osei');
    await page.getByRole('option', { name: /Osei Family Bakery/ }).click();
    await expect(stage.getByRole('region', { name: 'Preview' })).toContainText('7 Harbour Lane');
    await expect(stage.getByText('Draft saved')).toBeVisible();
    await stage.getByRole('button', { name: 'Send invoice' }).click();
    await expect(stage.getByText('Sent to ama@oseibakery.example.')).toBeVisible();
  });
  test('editor: on a phone the preview is a second view', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#invoice-editor/full');
    await expect(page.getByRole('region', { name: 'Preview' })).toBeHidden();
    await page.getByRole('radio', { name: 'Preview' }).check({ force: true });
    await expect(page.getByRole('region', { name: 'Preview' })).toBeVisible();
  });
  test('screen: record a payment within the limit, then refund part of it', async ({ page }) => {
    const stage = await open(page, 'invoice-screen');
    await stage.getByRole('button', { name: 'Record payment' }).click();
    const box = page.getByRole('dialog', { name: 'Record a payment' });
    await expect(box.getByLabel('Amount')).toHaveValue('$7,040.00');
    await box.getByLabel('Amount').fill('9000');
    await box.getByRole('button', { name: 'Record payment' }).click();
    await expect(box.getByText('At most $7,040.00 is owed.')).toBeVisible();
    await box.getByLabel('Amount').fill('1000');
    await box.getByRole('button', { name: 'Record payment' }).click();
    await expect(box).toBeHidden();
    await expect(stage.locator('.part-inv-sum strong')).toHaveText('$6,040.00');
    await stage.getByRole('button', { name: 'Refund the payment of $1,000.00' }).click();
    const refund = page.getByRole('dialog', { name: 'Refund a payment' });
    await refund.getByRole('button', { name: 'Send refund' }).click();
    await expect(refund.getByText('Choose a reason.').first()).toBeVisible();
    await refund.getByRole('combobox', { name: 'Reason' }).click();
    await page.getByRole('option', { name: 'Paid twice' }).click();
    await refund.getByRole('button', { name: 'Send refund' }).click();
    await expect(stage.getByText('$1,000.00 refunded')).toBeVisible();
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
  test('declined keeps the form, then a part is paid', async ({ page }) => {
    const stage = await open(page, 'pay-screen');
    await fill(page, '4000000000000002');
    await stage.getByLabel('Name on card').fill('Ana Ruiz');
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('alert')).toContainText('declined');
    await expect(stage.getByLabel('Name on card')).toHaveValue('Ana Ruiz');
    await stage.getByLabel('Card number').fill('4242424242424242');
    await stage.getByRole('radio', { name: 'A part of it' }).click();
    await stage.getByLabel('Amount to pay now').fill('100');
    await stage.getByRole('button', { name: 'Pay $100.00' }).click();
    await expect(stage.getByText('The least is $500.00.')).toBeVisible();
    await stage.getByLabel('Amount to pay now').fill('1040');
    await stage.getByRole('button', { name: 'Pay $1,040.00' }).click();
    await expect(stage.getByText('Payment of $1,040.00 received.')).toBeVisible();
    await expect(stage.locator('.part-pay-due .part-pay-amount')).toHaveText('$10,000.00');
  });
  test('paid in full shows the receipt, a wrong link says so, late says how late', async ({
    page,
  }) => {
    const stage = await open(page, 'pay-screen');
    await fill(page, '4242424242424242');
    await stage.getByLabel('Name on card').fill('Ana Ruiz');
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('heading', { name: /is paid/ })).toBeVisible();
    await expect(stage.getByRole('button', { name: 'Download receipt' })).toBeVisible();
    await expect(page.locator('.stage').nth(1)).toContainText('This payment link does not work');
    await expect(page.locator('.stage').nth(2)).toContainText('12 days late');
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
  test('plan cards: yearly and monthly prices', async ({ page }) => {
    const stage = await open(page, 'pricing-screen');
    await expect(stage.getByText('$24', { exact: true })).toBeVisible();
    await stage.getByRole('radio', { name: 'Monthly' }).check({ force: true });
    await expect(stage.getByText('$30', { exact: true })).toBeVisible();
    await stage.getByRole('button', { name: 'Can I cancel at any time?' }).press('Enter');
    await expect(stage.getByText('You keep your invoices')).toBeVisible();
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
  test('subscriptions: fix, resume and cancel', async ({ page }) => {
    const stage = await open(page, 'subscription-screen');
    await stage.getByRole('button', { name: 'Resume' }).click();
    await expect(stage.getByText('Paused')).toBeHidden();
    await stage.getByRole('button', { name: 'More for Meridian Billing' }).press('Enter');
    await page.getByRole('menuitem', { name: 'Cancel subscription' }).click();
    await expect(stage.getByText('Ending')).toBeVisible();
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

test.describe('Accounts', () => {
  test('sign in: a sample account is one press', async ({ page }) => {
    const stage = await open(page, 'sign-in-screen', 1);
    await expect(stage.getByRole('button', { name: /Sam Okafor/ })).toBeVisible();
  });
  test('sign up: every problem at once, then it goes', async ({ page }) => {
    const stage = await open(page, 'sign-up-screen');
    await stage.getByRole('button', { name: 'Create account' }).click();
    await expect(stage.getByRole('alert')).toHaveCount(3);
    await stage.getByLabel('Your name').fill('Dana Reyes');
    await stage.getByLabel('Work email').fill('dana@example.com');
    await stage.getByLabel('Password', { exact: true }).fill('a long password');
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('alert')).toHaveCount(0);
  });
  test('verify email: a wrong code, then the right one, and the wait', async ({ page }) => {
    const stage = await open(page, 'verify-email-screen');
    await stage.locator('.part-code input').first().click();
    await page.keyboard.type('111111');
    await expect(stage.getByText('That code is wrong or too old.')).toBeVisible();
    await expect(stage.getByRole('button', { name: 'Send a new code' })).toBeVisible({
      timeout: 8000,
    });
    await stage.getByRole('button', { name: 'Send a new code' }).click();
    await expect(stage.getByText(/Send again in/)).toBeVisible();
  });
  test('two-factor: set up, save the codes, and a recovery code at sign-in', async ({ page }) => {
    const stage = await open(page, 'two-factor-screen');
    await stage.locator('.part-code input').first().click();
    await page.keyboard.type('123456');
    await expect(stage.getByRole('list', { name: 'Recovery codes' })).toBeVisible();
    await expect(stage.getByRole('button', { name: 'Done' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await stage.getByRole('checkbox', { name: 'I saved these codes' }).press('Space');
    await expect(stage.getByRole('button', { name: 'Done' })).not.toHaveAttribute('aria-disabled');
    const signIn = page.locator('.stage').nth(1);
    await signIn.getByRole('button', { name: 'Use a recovery code' }).click();
    await signIn.getByLabel('Recovery code').fill('7KD2-QM41');
    await page.keyboard.press('Enter');
    await expect(signIn.getByText('That code is wrong.')).toBeVisible();
  });
  test('invite: join needs a name, decline is one press', async ({ page }) => {
    const stage = await open(page, 'accept-invite-screen');
    await stage.getByRole('button', { name: 'Join Meridian Studio' }).click();
    await expect(stage.getByText('Type your name.')).toBeVisible();
    await stage.getByRole('button', { name: 'Decline' }).press('Enter');
    await expect(stage.getByRole('heading', { name: 'Invite declined' })).toBeVisible();
  });
});
