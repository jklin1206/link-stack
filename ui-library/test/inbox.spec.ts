import { expect, test, type Page } from '@playwright/test';
import { readLine } from '../src/ui/when';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const full = async (page: Page, id: string) => {
  await page.goto(`/#${id}/full`);
};
const stage = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  return page.locator('.stage').first();
};
const reply = (page: Page) => page.getByRole('textbox', { name: 'Reply to Maya Okafor' });

test.describe('A day and a time in one line', () => {
  const now = '2027-01-14T10:00';
  test('they leave the title, and a number in it stays', () => {
    const read = readLine('Call Ana tomorrow 10:00', now);
    expect(read.title).toBe('Call Ana');
    expect(read.due?.getDate()).toBe(15);
    expect(read.due?.getHours()).toBe(10);
    expect(readLine('Order 40 chairs', now)).toEqual({
      title: 'Order 40 chairs',
      hasTime: false,
    });
    expect(readLine('Send the deck next week', now).due?.getDate()).toBe(21);
    expect(readLine('Standup 3pm', now).due?.getHours()).toBe(15);
  });
});

test.describe('Inbox', () => {
  test('J, K and X work the list, and R and N write', async ({ page }) => {
    await full(page, 'inbox-screen');
    await page.keyboard.press('j');
    await expect(page.getByRole('heading', { name: /Charged twice/ })).toBeVisible();
    await page.keyboard.press('k');
    await expect(page.getByRole('heading', { name: /Booking export/ })).toBeVisible();
    await page.keyboard.press('x');
    await expect(page.getByRole('toolbar', { name: 'Chosen items' })).toContainText('1 chosen');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('toolbar', { name: 'Chosen items' })).toBeHidden();
    await page.keyboard.press('n');
    await page.keyboard.type('For ops');
    await expect(page.getByRole('textbox', { name: 'Internal note' })).toHaveValue('For ops');
    await page.getByRole('heading', { name: /Booking export/ }).click();
    await page.keyboard.press('r');
    await expect(reply(page)).toBeFocused();
  });
  test('? shows the keys, but not while typing', async ({ page }) => {
    await full(page, 'inbox-screen');
    await page.getByRole('searchbox').fill('zzz?');
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeHidden();
    await expect(page.getByText('No conversation matches')).toBeVisible();
    await page.getByRole('button', { name: 'Clear the search' }).click();
    await page.getByRole('button', { name: 'Keyboard shortcuts' }).click();
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  });
  test('choose two and close them', async ({ page }) => {
    await full(page, 'inbox-screen');
    await page.getByRole('checkbox', { name: /^Choose Jonas/ }).check();
    await page.getByRole('checkbox', { name: /^Choose Priya/ }).check();
    await page
      .getByRole('toolbar', { name: 'Chosen items' })
      .getByRole('button', { name: 'Close', exact: true })
      .click();
    await expect(page.getByRole('button', { name: /Jonas Weber/ })).toBeHidden();
    await expect(page.getByRole('button', { name: /Priya Raman/ })).toBeHidden();
  });
  test('send, then take back puts the text into the box again', async ({ page }) => {
    await full(page, 'inbox-screen');
    await reply(page).fill('One month at a time works today.');
    await page.keyboard.press('ControlOrMeta+Enter');
    const thread = page.getByRole('log', { name: 'Conversation' });
    await expect(thread.getByText('One month at a time works today.')).toBeVisible();
    await expect(reply(page)).toHaveValue('');
    await page.getByRole('button', { name: 'Take back' }).click();
    await expect(thread.getByText('One month at a time works today.')).toBeHidden();
    await expect(reply(page)).toHaveValue('One month at a time works today.');
  });
  test('the text of each conversation is kept', async ({ page }) => {
    await full(page, 'inbox-screen');
    await reply(page).fill('Half a sentence');
    await page.getByRole('button', { name: /Jonas Weber/ }).click();
    await expect(page.getByRole('textbox', { name: 'Reply to Jonas Weber' })).toHaveValue('');
    await page.getByRole('button', { name: /Maya Okafor/ }).click();
    await expect(reply(page)).toHaveValue('Half a sentence');
  });
  test('a saved reply fills in the name, from the keyboard', async ({ page }) => {
    await full(page, 'inbox-screen');
    await reply(page).click();
    await page.keyboard.press('ControlOrMeta+;');
    await page.getByRole('combobox', { name: 'Saved replies' }).fill('refund');
    await page.keyboard.press('Enter');
    await expect(reply(page)).toHaveValue(/^Hi Maya, the refund is on its way/);
  });
  test('a draft streams in with sources, and goes back to my text', async ({ page }) => {
    await full(page, 'inbox-screen');
    await reply(page).fill('My words');
    await page.getByRole('button', { name: 'Draft', exact: true }).click();
    await expect(page.getByText('Draft. Check it before you send.')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Sources used' })).toContainText('size limits');
    await page.getByRole('button', { name: 'Shorter' }).click();
    await expect(reply(page)).toHaveValue(/We are fixing the timeout/);
    await page.getByRole('button', { name: 'Back to my text' }).click();
    await expect(reply(page)).toHaveValue('My words');
  });
  test('assign with a number key, and the thread says so', async ({ page }) => {
    await full(page, 'inbox-screen');
    await page.getByRole('button', { name: /^Assign to/ }).click();
    await expect(page.getByRole('combobox', { name: 'Assign to' })).toBeFocused();
    await page.keyboard.press('2');
    await expect(page.getByText('Dana Reyes assigned this to Noor Haddad')).toBeVisible();
  });
  test('a new tag is made from the typed words', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await full(page, 'inbox-screen');
    await page.getByRole('button', { name: 'Add a tag' }).click();
    await page.getByRole('combobox', { name: 'Tags' }).fill('Churn risk');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Remove Churn risk' })).toBeAttached();
  });
  test('the customer panel hides', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await full(page, 'inbox-screen');
    await expect(page.getByRole('complementary', { name: 'Customer' })).toBeVisible();
    await page.getByRole('button', { name: 'Hide the customer' }).click();
    await expect(page.getByRole('complementary', { name: 'Customer' })).toBeHidden();
  });
  test('at 820 the customer is a drawer', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 900 });
    await full(page, 'inbox-screen');
    await page.getByRole('button', { name: 'Show the customer' }).click();
    await expect(page.getByRole('dialog', { name: 'Customer' })).toContainText('$14,880');
  });
  test('on a phone: one side at a time, and the way back keeps the place', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await full(page, 'inbox-screen');
    const rows = page.locator('.part-inbox-rows');
    await rows.evaluate((el) => (el.scrollTop = 200));
    await page.getByRole('button', { name: /Lena Fischer/ }).click();
    await expect(page.getByRole('heading', { name: /pause a pass/ })).toBeVisible();
    await expect(page.getByRole('searchbox')).toBeHidden();
    await page.getByRole('button', { name: 'Back to the list' }).click();
    await expect(page.getByRole('searchbox')).toBeVisible();
    expect(await rows.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
  });
});

test.describe('Thread', () => {
  test('a failed message stays, and tries again', async ({ page }) => {
    const part = await stage(page, 'thread');
    await expect(part.getByRole('alert')).toHaveText('Not sent');
    await part.getByRole('button', { name: 'Try again' }).click();
    await expect(part.getByRole('alert')).toBeHidden();
    await expect(
      part.getByRole('article', { name: 'Internal note from Noor Haddad' }),
    ).toBeVisible();
    await expect(part.getByRole('separator', { name: 'New messages' })).toBeVisible();
  });
});

test.describe('Record', () => {
  test('a fact changes where it stands', async ({ page }) => {
    await full(page, 'record-screen');
    await page.getByRole('button', { name: 'Seats: 40. Edit' }).click();
    await page.keyboard.type('55');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Seats: 55. Edit' })).toBeFocused();
  });
  test('log a call, edit it, delete it and undo', async ({ page }) => {
    await full(page, 'record-screen');
    await page.getByRole('button', { name: 'Call', exact: true }).click();
    await page.getByRole('textbox', { name: 'What was said?' }).fill('Start in March.');
    await page.getByLabel('Duration in minutes').fill('12');
    await page.keyboard.press('ControlOrMeta+Enter');
    const call = page.getByRole('listitem').filter({ hasText: 'Start in March.' });
    await expect(call).toContainText('12 min');
    await call.getByRole('button', { name: 'Change this call' }).click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    await page.getByRole('textbox', { name: 'Edit the text' }).fill('Start in April.');
    await page.keyboard.press('ControlOrMeta+Enter');
    const changed = page.getByRole('listitem').filter({ hasText: 'Start in April.' });
    await changed.getByRole('button', { name: 'Change this call' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(page.getByText('Call deleted')).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('Start in April.')).toBeVisible();
    await page.getByRole('button', { name: /^Notes/ }).click();
    await expect(page.getByText('Start in April.')).toBeHidden();
  });
  test('tasks: add in one line, finish, undo and move', async ({ page }) => {
    const part = await stage(page, 'task-list');
    await part.getByRole('textbox', { name: 'Add a task' }).fill('Call Ana tomorrow 10:00');
    await expect(part.getByText('Tomorrow 10:00')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(part.getByRole('checkbox', { name: 'Call Ana' })).toBeVisible();
    await part.getByRole('checkbox', { name: 'Send the data terms to legal' }).click();
    await expect(part.getByRole('region', { name: 'Overdue' })).toBeHidden();
    await part.getByRole('button', { name: 'Undo' }).click();
    await expect(part.getByRole('region', { name: 'Overdue' })).toBeVisible();
    await part.getByRole('button', { name: /^Due date of Ask for a case study/ }).click();
    await page.getByRole('option', { name: /^Today/ }).click();
    await expect(part.getByRole('region', { name: 'Today' })).toContainText('case study');
  });
  test('snooze says the date, also for typed words', async ({ page }) => {
    const part = await stage(page, 'snooze-menu');
    await part.getByRole('button', { name: /^Snooze until/ }).click();
    await expect(page.getByRole('option', { name: /Tomorrow.*Thu 9:00/ })).toBeVisible();
    await page.getByRole('textbox', { name: 'Day' }).fill('next fri');
    await expect(page.getByRole('status').filter({ hasText: 'Jan 22' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(part.getByRole('button', { name: /^Snooze until/ })).toContainText('Jan 22');
  });
});

test.describe('Command palette', () => {
  test('recent first, then matches, then an offer to make it', async ({ page }) => {
    const part = await stage(page, 'command-palette');
    await part.getByRole('button', { name: /Search or press/ }).click();
    await expect(page.getByRole('option').first()).toContainText('Fern & Co renewal');
    await page.keyboard.type('may');
    await expect(page.locator('.part-palette mark')).toHaveText('May');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('zebra');
    await expect(page.getByText('Nothing found for “zebra”.')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(part.getByText('New: zebra')).toBeVisible();
  });
});
