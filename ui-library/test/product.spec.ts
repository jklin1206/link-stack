import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string) => {
  await page.goto(`/#${id}/full`);
  return page.locator('.full > div');
};

test('a vote shows at once, a second press takes it back, the width holds', async ({ page }) => {
  const part = await open(page, 'vote-button');
  const vote = part.getByRole('button', { name: 'Vote for Dark mode, 99 votes' });
  const width = (await vote.boundingBox())!.width;
  await vote.click();
  const voted = part.getByRole('button', { name: 'Vote for Dark mode, 100 votes' });
  await expect(voted).toHaveAttribute('aria-pressed', 'true');
  expect((await voted.boundingBox())!.width).toBe(width);
  await page.keyboard.press('Space');
  await expect(vote).toHaveAttribute('aria-pressed', 'false');
  const off = part.getByRole('button', { name: /Zapier/ });
  await expect(off).toHaveAttribute('aria-disabled', 'true');
  await off.click({ force: true });
  await expect(
    part.getByRole('tooltip').or(page.getByText('Sign in to vote').last()),
  ).toBeVisible();
});

test('notifications: the count, open one, mark all read', async ({ page }) => {
  const part = await open(page, 'notifications');
  await part.getByRole('button', { name: 'Notifications, 2 not read' }).press('Enter');
  await page.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(page.getByRole('button', { name: 'Notifications, all read' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(part.getByRole('button', { name: 'Notifications, all read' })).toBeFocused();
});

test('the tour steps by keyboard and mouse, and Escape leaves', async ({ page }) => {
  const part = await open(page, 'product-tour');
  const start = part.getByRole('button', { name: 'Show me around' });
  await start.click();
  const card = page.getByRole('dialog');
  await expect(card).toBeFocused();
  await expect(card).toContainText('Book a visit');
  await page.keyboard.press('ArrowRight');
  await expect(card).toContainText('See your crew');
  await card.getByRole('button', { name: 'Next' }).click();
  await card.getByRole('button', { name: 'Back' }).click();
  await expect(card).toContainText('See your crew');
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await expect(start).toBeFocused();
});

test('what is new: the count clears, and typed feedback survives a press outside', async ({
  page,
}) => {
  const part = await open(page, 'whats-new');
  await part.getByRole('button', { name: /1 not read/ }).click();
  const box = page.getByRole('dialog');
  await box.getByRole('radio', { name: 'Feedback' }).check();
  await box.getByRole('button', { name: 'Send' }).click();
  await expect(box.getByRole('alert')).toHaveText('Write a few words first.');
  await box.getByRole('textbox').fill('Add a dark mode');
  await page.mouse.click(5, 300);
  await expect(box.getByRole('textbox')).toHaveValue('Add a dark mode');
  await box.getByRole('button', { name: 'Send' }).click();
  await expect(box.getByText('Sent. Thank you.')).toBeVisible();
});

const select = (page: Page, text: string) =>
  page.getByRole('textbox', { name: 'Announcement' }).evaluate((box: HTMLTextAreaElement, word) => {
    const at = box.value.indexOf(word);
    box.focus();
    box.setSelectionRange(at, at + word.length);
  }, text);

test.describe('Text editor', () => {
  test('buttons and shortcuts set and clear marks, and undo works', async ({ page }) => {
    const part = await open(page, 'text-editor');
    const box = part.getByRole('textbox', { name: 'Announcement' });
    await box.fill('Ship the report today');
    await select(page, 'report');
    const bold = part.getByRole('button', { name: 'Bold' });
    await bold.click();
    await expect(box).toHaveValue('Ship the **report** today');
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ControlOrMeta+b');
    await expect(box).toHaveValue('Ship the report today');
    await part.getByRole('button', { name: 'Bulleted list' }).click();
    await expect(box).toHaveValue('- Ship the report today');
    await part.getByRole('button', { name: 'Undo' }).click();
    await expect(box).toHaveValue('Ship the report today');
    await part.getByRole('button', { name: 'Redo' }).click();
    await expect(box).toHaveValue('- Ship the report today');
    await box.press('End');
    await box.press('Enter');
    await page.keyboard.type('Then call');
    await expect(box).toHaveValue('- Ship the report today\n- Then call');
    await box.press('Enter');
    await box.press('Enter');
    await expect(box).toHaveValue('- Ship the report today\n- Then call\n');
  });

  test('a link and a picture ask what they need, and preview shows the text', async ({ page }) => {
    const part = await open(page, 'text-editor');
    const box = part.getByRole('textbox', { name: 'Announcement' });
    await box.fill('See the guide.');
    await select(page, 'guide');
    await page.keyboard.press('ControlOrMeta+k');
    await part.getByRole('textbox', { name: 'Address of the link' }).fill('example.com/guide');
    await page.keyboard.press('Enter');
    await expect(box).toHaveValue('See the [guide](https://example.com/guide).');
    await box.press('End');
    await part
      .locator('input[type=file]')
      .setInputFiles({ name: 'van.png', mimeType: 'image/png', buffer: Buffer.from('a') });
    await part.getByRole('textbox', { name: 'What the picture shows' }).fill('A loaded van');
    await part.getByRole('button', { name: 'Add picture' }).click();
    await expect(box).toHaveValue(/!\[A loaded van\]\(blob:/);
    await part.getByRole('radio', { name: 'Preview' }).check();
    await expect(part.locator('.part-editor-preview')).toContainText('See the [guide]');
    await expect(part.getByRole('button', { name: 'Bold' })).toBeDisabled();
  });
});

test('idea form: similar ideas show while typing', async ({ page }) => {
  const part = await open(page, 'idea-form');
  await part.getByRole('textbox').first().fill('offline');
  await expect(part.getByText('Work offline on site')).toBeVisible();
});

test('reactions: a press takes mine back', async ({ page }) => {
  const part = await open(page, 'reactions');
  const mine = part.getByRole('button', { pressed: true });
  await expect(mine).toHaveCount(1);
  await mine.click();
  await expect(part.getByRole('button', { pressed: true })).toHaveCount(0);
});
