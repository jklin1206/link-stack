import { expect, test, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string, stage = 0) => {
  await page.goto(`/#${id}`);
  return page.locator('.stage').nth(stage);
};
const full = async (page: Page) => {
  await page.goto('/#chat-screen/full');
  return page.locator('.part-chat-screen');
};

test.describe('Markdown', () => {
  test('headings, lists, a table, code, and no script from the text', async ({ page }) => {
    const part = await open(page, 'markdown');
    await expect(part.getByRole('heading', { name: 'What to do today' })).toBeVisible();
    await expect(part.getByRole('cell', { name: '$1,520.00' })).toHaveCSS('text-align', 'right');
    await expect(part.getByRole('img', { name: 'Done' })).toBeVisible();
    await expect(part.getByRole('button', { name: 'Copy' })).toBeVisible();
    await part.getByRole('button', { name: 'Harbor email' }).focus();
    await expect(part.getByText('A customs form is missing.')).toBeVisible();
    await expect(part.getByRole('link', { name: 'PO-6038' })).toHaveAttribute(
      'href',
      '/orders/6038',
    );
  });
  test('while it writes, no mark shows', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const part = await open(page, 'markdown');
    await part.getByRole('button', { name: 'Write it again' }).click();
    const text = part.locator('.part-markdown');
    await expect(text).toHaveAttribute('aria-busy', 'true');
    for (let look = 0; look < 16; look += 1) {
      const seen = await text.evaluate((node) => {
        const copy = node.cloneNode(true) as HTMLElement;
        for (const code of copy.querySelectorAll('pre, code')) code.remove();
        return copy.textContent;
      });
      expect(seen).not.toMatch(/\*\*|\|\s*-|##|\]\(|\[\^/);
      await page.waitForTimeout(120);
    }
  });
});

test.describe('Tool call', () => {
  test('a run of calls opens, then a call, then the raw data', async ({ page }) => {
    const part = await open(page, 'tool-call');
    await part.getByRole('button', { name: 'Read 3 orders and 2 emails' }).press('Enter');
    await part.getByRole('button', { name: /Looked up order #6038/ }).click();
    await expect(part.getByRole('region', { name: 'Result' })).toContainText('Held at customs');
    await part.getByRole('button', { name: 'Show raw data' }).click();
    await expect(part.getByText('"order_id": "PO-6038"')).toBeVisible();
    await expect(part.getByText('The carrier did not answer')).toBeVisible();
    await expect(part.getByText('Needs approval')).toBeVisible();
  });
});

test.describe('Approval', () => {
  test('a changed value goes with the yes, and Undo asks again', async ({ page }) => {
    const part = await open(page, 'approval', 1);
    const amount = part.getByLabel('Kilos');
    await amount.fill('900');
    await part.getByRole('button', { name: 'Order', exact: true }).click();
    await expect(part.getByRole('alert')).toHaveText('Give an amount up to 200.');
    await expect(amount).toBeFocused();
    await amount.fill('25');
    await expect(part.getByText('Proposed: 75')).toBeVisible();
    await part.getByRole('button', { name: 'Order', exact: true }).click();
    await expect(part.getByText('25 kg ordered')).toBeVisible();
    await expect(part.getByText('By Dana Reyes')).toBeVisible();
    await part.getByRole('button', { name: 'Undo' }).click();
    await expect(part.getByRole('button', { name: 'Order', exact: true })).toBeVisible();
  });
  test('a no asks why first, and Escape goes back', async ({ page }) => {
    const part = await open(page, 'approval', 1);
    await part.getByRole('button', { name: 'Reject' }).click();
    const why = part.getByLabel('Why not? The agent reads this.');
    await expect(why).toBeFocused();
    await why.press('Escape');
    await expect(why).toBeHidden();
    await part.getByRole('button', { name: 'Reject' }).click();
    await why.fill('Ask for a photo first');
    await part.getByRole('button', { name: 'Reject' }).click();
    await expect(part.getByText('Nothing changed')).toBeVisible();
  });
  test('in a list it is folded, and opens', async ({ page }) => {
    const part = await open(page, 'approval', 2);
    await expect(part.getByText('$212.40')).toBeHidden();
    await part.getByRole('button', { name: /Send PO 4830/ }).press('Enter');
    await expect(part.getByText('$212.40')).toBeVisible();
    await part.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(part.getByText('Approved')).toBeVisible();
  });
});

test.describe('Composer', () => {
  test('files are chosen, shown and removed, and an upload holds Send', async ({ page }) => {
    const part = await open(page, 'message', 1);
    await part.getByLabel('Message').fill('Check these');
    await expect(part.getByRole('button', { name: 'Send' })).toBeDisabled();
    await part.getByRole('button', { name: 'Remove delivery-photos.zip' }).click();
    await expect(part.getByRole('button', { name: 'Send' })).toBeEnabled();
    await part.locator('input[type=file]').setInputFiles({
      name: 'note.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('a'),
    });
    await expect(part.getByRole('list', { name: 'Attached files' })).toContainText('note.txt');
    await part.getByLabel('Message').press('Enter');
    await expect(part.getByLabel('Message')).toHaveValue('');
    await expect(part.getByRole('list', { name: 'Attached files' })).toBeHidden();
  });
  test('the model menu says what each is for, by keys', async ({ page }) => {
    const part = await open(page, 'message', 1);
    await part.getByRole('button', { name: 'Model: Quick' }).press('Enter');
    await expect(page.getByRole('menuitemradio', { name: /Careful/ })).toContainText(
      'Slower and costs more',
    );
    await expect(page.getByRole('menuitemradio', { name: /Quick/ })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(part.getByRole('button', { name: 'Model: Careful' })).toBeVisible();
  });
  test('blocked says why, with the way out', async ({ page }) => {
    const part = await open(page, 'message', 2);
    await expect(part.getByLabel('Message')).toBeDisabled();
    await expect(part.getByText('The monthly limit of $250 is reached.')).toBeVisible();
    await expect(part.getByRole('button', { name: 'Raise the limit' })).toBeEnabled();
  });
});

test.describe('Conversation', () => {
  test('versions, edit and send again, and a failed turn', async ({ page }) => {
    const part = await open(page, 'conversation', 1);
    await expect(part.getByText('Yesterday')).toBeVisible();
    await part.getByRole('button', { name: 'Previous answer' }).click();
    await expect(part.getByText('1 of 2')).toBeVisible();
    await part.getByRole('button', { name: 'Edit' }).first().click();
    const box = part.getByLabel('Edit your message');
    await expect(box).toBeFocused();
    await box.fill('And the blue ones?');
    await box.press('Enter');
    await expect(part.getByText('And the blue ones?')).toBeVisible();
    await part.getByRole('button', { name: 'Good answer' }).click();
    await expect(part.getByRole('button', { name: 'Good answer' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(part.getByRole('alert')).toContainText('did not answer');
    await part.getByRole('button', { name: 'Try again' }).click();
    await expect(part.getByText('The draft is ready')).toBeVisible();
  });
});

test.describe('Chat history', () => {
  test('search, rename, pin, delete and undo', async ({ page }) => {
    const part = await open(page, 'chat-history');
    const search = part.getByRole('searchbox', { name: 'Search chats' });
    await search.fill('zzz');
    await expect(part.getByText('No chat matches “zzz”.')).toBeVisible();
    await part.getByRole('button', { name: 'Clear the search' }).click();
    await part.getByRole('button', { name: 'Glove prices', exact: true }).press('F2');
    const name = part.getByLabel('Chat name');
    await name.fill('Gloves');
    await name.press('Enter');
    await expect(part.getByRole('button', { name: 'Gloves', exact: true })).toBeFocused();
    await part.getByRole('button', { name: 'Actions for Gloves' }).click();
    await page.getByRole('menuitem', { name: 'Pin' }).click();
    await expect(part.getByRole('region', { name: 'Pinned' })).toContainText('Gloves');
    await part.getByRole('button', { name: 'Actions for Gloves' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await expect(part.getByText('Deleted “Gloves”')).toBeVisible();
    await part.getByRole('button', { name: 'Undo' }).click();
    await expect(part.getByRole('button', { name: 'Gloves', exact: true })).toBeVisible();
  });
});

test.describe('Chat screen', () => {
  test('a new chat: choose an agent, press a starter, and it joins the history', async ({
    page,
  }) => {
    const screen = await full(page);
    await screen.getByRole('button', { name: 'New chat' }).first().click();
    await screen.getByRole('radio', { name: 'Stock' }).click();
    await expect(screen.getByText('Counts what is on hand')).toBeVisible();
    await screen.getByRole('button', { name: /Compare glove prices/ }).click();
    await expect(screen.getByRole('heading', { name: /Compare glove prices/ })).toBeVisible();
    await expect(screen.getByText('I can write that email for you now.')).toBeVisible();
    await expect(
      screen.getByRole('navigation', { name: 'Past chats' }).getByText('Compare glove prices'),
    ).toBeVisible();
  });
  test('on a phone the history is a view with a way back', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const screen = await full(page);
    await expect(screen.getByRole('navigation', { name: 'Past chats' })).toBeHidden();
    await screen.getByRole('button', { name: 'Past chats' }).click();
    await expect(screen.getByRole('log')).toBeHidden();
    await screen.getByRole('button', { name: 'Glove prices', exact: true }).click();
    await expect(screen.getByRole('log')).toContainText('Nothing has changed since then.');
    await screen.getByRole('button', { name: 'Past chats' }).click();
    await screen.getByRole('button', { name: 'Back to the chat' }).click();
    await expect(screen.getByRole('log')).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });
});

test.describe('Usage budget', () => {
  test('forecast, and a new limit', async ({ page }) => {
    const part = await open(page, 'usage-budget');
    await expect(part.getByText('The limit is reached around')).toBeVisible();
    await part.getByRole('button', { name: 'Change limit' }).click();
    const field = part.getByLabel('Monthly limit');
    await field.fill('abc');
    await expect(part.getByRole('button', { name: 'Save' })).toBeDisabled();
    await field.fill('150');
    await field.press('Enter');
    await expect(part.getByText('The limit is reached.')).toBeVisible();
    await expect(part.getByRole('meter')).toHaveAttribute('aria-valuenow', '150');
  });
});
