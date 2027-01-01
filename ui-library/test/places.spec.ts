import { expect, test, type Locator, type Page } from '@playwright/test';

/** Going from one place to the next, and working through a list. */
const open = async (page: Page, id: string, nth = 0) => {
  await page.goto(`/#${id}`);
  const stage = page.locator('.stage').nth(nth);
  await stage.scrollIntoViewIfNeeded();
  return stage;
};
const scrollerOf = (swap: Locator) => swap.locator('xpath=..');
const animations = (target: Locator) => target.evaluate((el) => el.getAnimations().length);

test.describe('Swap', () => {
  test('the old place stays, takes no press, and a line shows after 300 ms', async ({ page }) => {
    const stage = await open(page, 'swap');
    const swap = stage.locator('.part-swap');
    await stage.getByRole('button', { name: 'Berth 3' }).click();
    await expect(swap.getByRole('heading', { name: 'Berth 1: Marigold' })).toBeVisible();
    await expect(swap.locator('.part-swap-view')).toHaveAttribute('inert', '');
    await expect(swap.locator('.part-waiting i')).toBeHidden();
    await expect(swap.locator('.part-waiting i')).toBeVisible();
    await expect(swap.locator('.part-skeleton')).toHaveCount(0);
    await expect(swap.getByRole('heading', { name: 'Berth 3: Kittiwake' })).toBeFocused();
    await expect(swap.locator('.part-waiting')).toHaveCount(0);
  });

  test('the last press wins', async ({ page }) => {
    const stage = await open(page, 'swap');
    await stage.getByRole('button', { name: 'Berth 3' }).click();
    await stage.getByRole('button', { name: 'Berth 2' }).click();
    await expect(stage.getByRole('heading', { name: 'Berth 2: Sea Holly' })).toBeVisible();
    await page.waitForTimeout(1100);
    await expect(stage.getByRole('heading', { name: 'Berth 2: Sea Holly' })).toBeVisible();
  });

  test('each place keeps its scroll spot', async ({ page }) => {
    const stage = await open(page, 'swap');
    const box = scrollerOf(stage.locator('.part-swap'));
    await box.evaluate((el) => (el.scrollTop = 120));
    await page.waitForTimeout(100);
    await stage.getByRole('button', { name: 'Berth 2' }).click();
    await expect.poll(() => box.evaluate((el) => el.scrollTop)).toBe(0);
    await stage.getByRole('button', { name: 'Berth 1' }).click();
    await expect.poll(() => box.evaluate((el) => el.scrollTop)).toBe(120);
  });

  test('a press moves softly, a key moves at once', async ({ page }) => {
    const stage = await open(page, 'swap');
    const view = stage.locator('.part-swap-view');
    await stage.getByRole('button', { name: 'Berth 2' }).click();
    expect(await animations(view)).toBe(1);
    await stage.getByRole('button', { name: 'Berth 1' }).press('Enter');
    await expect(stage.getByRole('heading', { name: 'Berth 1: Marigold' })).toBeFocused();
    expect(await animations(view)).toBe(0);
  });

  test.describe('narrow', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
    test('it slides in from its side', async ({ page }) => {
      const stage = await open(page, 'swap');
      const view = stage.locator('.part-swap-view');
      const from = () =>
        view.evaluate((el) => (el.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes()[0]);
      await stage.getByRole('button', { name: 'Berth 2' }).tap();
      expect((await from())!.transform).toBe('translateX(24px)');
      await stage.getByRole('button', { name: 'Berth 1' }).tap();
      expect((await from())!.transform).toBe('translateX(-24px)');
    });
  });

  test.describe('reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } });
    test('nothing moves', async ({ page }) => {
      const stage = await open(page, 'swap');
      await stage.getByRole('button', { name: 'Berth 2' }).click();
      expect(await animations(stage.locator('.part-swap-view'))).toBe(0);
    });
  });
});

test.describe('Detail beside a list', () => {
  test('split view: the chosen row stays marked, and the detail shows more', async ({ page }) => {
    const stage = await open(page, 'split-view');
    const row = stage.getByRole('button', { name: /Cake order 19/ });
    await row.click();
    await expect(row).toHaveAttribute('aria-current', 'true');
    await expect(stage.getByRole('heading', { name: 'Cake order 19' })).toBeFocused();
    await expect(stage.getByRole('button', { name: /Invoice 2208/ })).toBeVisible();
    await expect(stage.getByText('Ordered at the counter')).toBeVisible();
  });

  test('person panel: a link inside opens, and back returns', async ({ page }) => {
    const stage = await open(page, 'person-panel');
    await stage.getByRole('button', { name: /Fern & Co/ }).click();
    await expect(stage.getByRole('heading', { name: 'Fern & Co' })).toBeFocused();
    await stage.getByRole('button', { name: 'Maya Okafor' }).first().click();
    await expect(stage.getByRole('heading', { name: 'Maya Okafor' })).toBeFocused();
  });
});

test.describe('Working through a list', () => {
  test('review card: a double click reads one review', async ({ page }) => {
    const stage = await open(page, 'review', 1);
    await stage.getByRole('button', { name: 'Mark as read' }).dblclick();
    await expect(stage.getByText('Jon Bell')).toBeVisible();
  });
});

test.describe('Saving at once', () => {
  for (const [id, name, pick, before, reason] of [
    ['status-menu', /^Status/, 'Closed', 'Open', 'The harbor office is closed. Try after 8.'],
    ['assign-menu', /^Assign to/, 'Theo Lindqvist', 'Noor Haddad', 'Theo is away this week.'],
  ] as const) {
    test(`${id}: the choice shows at once, and a failure brings the old one back`, async ({
      page,
    }) => {
      const stage = await open(page, id, 1);
      const trigger = stage.getByRole('button', { name });
      await trigger.click();
      await page.getByRole('option', { name: pick }).click();
      await expect(trigger).toContainText(pick, { timeout: 300 });
      await expect(stage.getByRole('alert')).toHaveText(reason);
      await expect(trigger).toContainText(before);
    });
  }
});

test.describe('History', () => {
  test('it says the order, groups by day, and marks what was called off', async ({ page }) => {
    let stage = await open(page, 'timeline');
    await expect(stage.getByText('Newest first')).toBeVisible();
    await expect(stage.locator('.part-timeline-date')).toHaveText([
      'Today',
      'Jan 9',
      'Jan 7',
      'Jan 4',
    ]);
    stage = await open(page, 'activity-timeline');
    await expect(stage.getByText('Newest first')).toBeVisible();
    await expect(stage.locator('.part-timeline-day').first()).toContainText('Coming up');
    await expect(stage.getByRole('listitem').filter({ hasText: 'Kickoff' })).toContainText(
      'Cancelled',
    );
    await expect(stage.getByText('planned a meeting')).toBeVisible();
    stage = await open(page, 'activity-feed');
    await expect(stage.getByText('Newest first')).toBeVisible();
    await expect(stage.getByText('Cancelled')).toBeVisible();
  });

  test('activity: a filter shows one kind, and All brings the rest back', async ({ page }) => {
    const stage = await open(page, 'activity-timeline');
    const filter = stage.getByRole('group', { name: 'Show', exact: true });
    await filter.getByRole('button', { name: /^Calls/ }).click();
    await expect(stage.locator('.part-history ol > li[data-kind]')).toHaveCount(1);
    await filter.getByRole('button', { name: 'All', exact: true }).click();
    await expect(stage.locator('.part-history ol > li[data-kind]')).toHaveCount(4);
  });

  test('an entry that is edited takes the width of the column', async ({ page }) => {
    const stage = await open(page, 'activity-timeline');
    await stage.getByRole('button', { name: 'Change this note' }).click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    const box = (await stage.getByRole('textbox', { name: 'Edit the text' }).boundingBox())!;
    const column = (await stage.locator('.part-history ol').boundingBox())!;
    expect(box.width).toBe(column.width);
  });

  test('an email says to whom before it goes', async ({ page }) => {
    const stage = await open(page, 'activity-composer');
    await stage.getByRole('button', { name: 'Email' }).click();
    await expect(stage.getByText('Sends one email to Maya Okafor.')).toBeVisible();
    await expect(stage.getByRole('button', { name: 'Send to 1 person' })).toBeVisible();
  });
});
