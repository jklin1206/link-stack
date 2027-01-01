import { expect, test, type Page } from '@playwright/test';
import { readLine } from '../src/base/when';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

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

test.describe('Reply box', () => {
  test('send, then take back puts the text into the box again', async ({ page }) => {
    const part = await stage(page, 'reply-box');
    await reply(page).fill('One month at a time works today.');
    await page.keyboard.press('ControlOrMeta+Enter');
    await expect(part.getByText('Reply: One month at a time works today.')).toBeVisible();
    await expect(reply(page)).toHaveValue('');
    await part.getByRole('button', { name: 'Take back' }).click();
    await expect(part.getByText('Reply: One month')).toBeHidden();
    await expect(reply(page)).toHaveValue('One month at a time works today.');
  });
  test('a saved reply fills in the name, from the keyboard', async ({ page }) => {
    await stage(page, 'reply-box');
    await reply(page).click();
    await page.keyboard.press('ControlOrMeta+;');
    await page.getByRole('combobox', { name: 'Saved replies' }).fill('call');
    await page.keyboard.press('Enter');
    await expect(reply(page)).toHaveValue(/^Hi Maya, shall we look/);
  });
  test('saved replies: Escape goes back to what opened them', async ({ page }) => {
    const part = await stage(page, 'reply-box');
    const button = part.getByRole('button', { name: /^Saved replies/ });
    const combo = page.getByRole('combobox', { name: 'Saved replies' });
    await button.click();
    await expect(combo).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await reply(page).click();
    await page.keyboard.press('ControlOrMeta+;');
    await expect(combo).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(combo).toBeHidden();
    await expect(reply(page)).toBeFocused();
  });
  test('a draft comes with sources, and goes back to my text', async ({ page }) => {
    const part = await stage(page, 'reply-box');
    await reply(page).fill('My words');
    await part.getByRole('button', { name: 'Draft', exact: true }).click();
    await expect(part.getByText('Draft. Check it before you send.')).toBeVisible();
    await expect(part.getByRole('list', { name: 'Sources used' })).toContainText('size limits');
    await part.getByRole('button', { name: 'Shorter' }).click();
    await expect(reply(page)).toHaveValue('Hi Maya, export by month for now.');
    await part.getByRole('button', { name: 'Back to my text' }).click();
    await expect(reply(page)).toHaveValue('My words');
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
