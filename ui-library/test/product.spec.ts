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

test('the board: similar ideas show while typing, and a post lands as new', async ({ page }) => {
  const part = await open(page, 'feedback-screen');
  const field = part.getByRole('textbox', { name: 'What would make this better for you?' });
  await field.click();
  await page.keyboard.type('offline visits');
  await expect(part.getByText('Already asked? Add your vote there.')).toBeVisible();
  await expect(part.getByRole('button', { name: /^Work offline on site/ }).first()).toBeVisible();
  await part.getByRole('textbox', { name: 'Title of your idea' }).fill('Dark theme for night work');
  await expect(part.getByText('Already asked?')).toBeHidden();
  await part.getByRole('button', { name: 'Post idea' }).click();
  await expect(part.getByRole('status').filter({ hasText: 'Posted.' })).toBeVisible();
  await expect(part.getByRole('heading', { name: /Dark theme for night work/ })).toBeVisible();
});

test('the board: an empty title is refused, search and status filter the list', async ({
  page,
}) => {
  const part = await open(page, 'feedback-screen');
  await part.getByRole('textbox', { name: 'What would make this better for you?' }).focus();
  await part.getByRole('button', { name: 'Post idea' }).click();
  await expect(part.getByRole('alert')).toHaveText('Give your idea a title.');
  await part.getByRole('searchbox', { name: 'Search ideas' }).fill('zzz');
  await expect(part.getByText('No ideas match')).toBeVisible();
  await part.getByRole('button', { name: 'Clear filters' }).click();
  await part.getByRole('tab', { name: /Shipped/ }).click();
  await expect(part.getByRole('list', { name: 'Ideas' }).getByRole('listitem')).toHaveCount(2);
});

test('the board keeps its order while a person votes', async ({ page }) => {
  const part = await open(page, 'feedback-screen');
  await part.getByRole('radio', { name: 'New' }).check();
  await part.getByRole('radio', { name: 'Top' }).check();
  const titles = part.getByRole('list', { name: 'Ideas' }).getByRole('heading');
  const before = await titles.allTextContents();
  await part.getByRole('button', { name: /Vote for Text the customer/ }).click();
  await expect(titles).toHaveText(before);
});

test('one idea: vote, follow and reply', async ({ page }) => {
  const part = await open(page, 'idea-screen');
  await part.getByRole('button', { name: /Vote for Work offline/ }).click();
  await expect(part.getByRole('button', { name: /215 votes/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await part.getByRole('button', { name: 'Following' }).click();
  await expect(part.getByRole('button', { name: 'Follow', exact: true })).toBeVisible();
  await part.getByRole('button', { name: 'Reply to Devon Achebe' }).click();
  await expect(part.getByRole('textbox', { name: 'Reply to Devon Achebe' })).toBeFocused();
  await page.keyboard.type('Yes, they will.');
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(part.getByRole('list', { name: 'Replies to Devon Achebe' })).toContainText(
    'Yes, they will.',
  );
});

test('the roadmap shows one column on a phone, with a switch', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const part = await open(page, 'roadmap-screen');
  await expect(part.getByRole('region', { name: 'In progress' })).toBeVisible();
  await expect(part.getByRole('region', { name: 'Planned' })).toBeHidden();
  await part.getByRole('radio', { name: /Planned/ }).check();
  await expect(part.getByRole('region', { name: 'Planned' })).toBeVisible();
});

test('the changelog: filter, react, subscribe and read one entry', async ({ page }) => {
  const part = await open(page, 'changelog-screen');
  await expect(part.getByText('2 new since your last visit')).toBeVisible();
  await part.getByRole('radio', { name: 'Fixed' }).check();
  await expect(part.getByRole('article')).toHaveCount(1);
  await part.getByRole('radio', { name: 'All' }).check();
  const useful = part.getByRole('button', { name: 'Useful, 24' }).first();
  await useful.click();
  await expect(part.getByRole('button', { name: 'Useful, 25' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await part.getByRole('button', { name: 'Subscribe' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill('nope');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Enter an email address');
  await page.getByRole('textbox', { name: 'Email' }).fill('sam@harbor.example');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').filter({ hasText: 'sam@harbor.example' })).toBeVisible();
  await page.keyboard.press('Escape');
  await part.getByRole('button', { name: 'The day view opens twice as fast' }).click();
  await expect(part.getByRole('heading', { level: 1 })).toHaveText(
    'The day view opens twice as fast',
  );
  await part.getByRole('button', { name: /^Previous/ }).click();
  await expect(part.getByRole('heading', { level: 1 })).toHaveText('Customers sign on the phone');
});

test('notifications: the count, open one, mark all read', async ({ page }) => {
  const part = await open(page, 'notifications');
  await part.getByRole('button', { name: 'Notifications, 2 not read' }).press('Enter');
  await page.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(page.getByRole('button', { name: 'Notifications, all read' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(part.getByRole('button', { name: 'Notifications, all read' })).toBeFocused();
});

test('help: results while typing, chosen with the arrows', async ({ page }) => {
  const part = await open(page, 'help-screen');
  const search = part.getByRole('combobox', { name: 'Search help' });
  await search.fill('report');
  await expect(part.getByRole('option')).toHaveCount(2);
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(part.getByRole('heading', { level: 1 })).toBeVisible();
  await part.getByRole('button', { name: 'Help', exact: true }).first().click();
  await part.getByRole('combobox').fill('zzzz');
  await expect(part.getByText('No article matches “zzzz”.')).toBeVisible();
  await part.getByRole('combobox').press('Escape');
  await part.getByRole('button', { name: /Scheduling/ }).click();
  await expect(part.getByRole('heading', { name: 'Scheduling' })).toBeVisible();
});

test('help article: contents move the focus, and a no asks why', async ({ page }) => {
  const part = await open(page, 'help-article');
  await part.getByRole('button', { name: 'Stop a repeating visit' }).press('Enter');
  await expect(part.getByRole('heading', { name: 'Stop a repeating visit' })).toBeFocused();
  await part.getByRole('button', { name: 'No', exact: true }).click();
  await part.getByRole('textbox', { name: /What was missing/ }).fill('Holidays');
  await part.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(part.getByText('Thanks for telling us.')).toBeVisible();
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

test('the public frame marks the place a person is on', async ({ page }) => {
  const part = await open(page, 'public-frame');
  await part.getByRole('button', { name: 'Roadmap' }).press('Enter');
  await expect(part.getByRole('button', { name: 'Roadmap' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});
