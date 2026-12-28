import { expect, test, type Locator, type Page } from '@playwright/test';

/** Going from one place to the next, and working through a list. */
const open = async (page: Page, id: string, nth = 0) => {
  await page.goto(`/#${id}`);
  const stage = page.locator('.stage').nth(nth);
  await stage.scrollIntoViewIfNeeded();
  return stage;
};
const full = (page: Page, id: string) => page.goto(`/#${id}/full`);
const scrollerOf = (swap: Locator) => swap.locator('xpath=..');
const animations = (target: Locator) => target.evaluate((el) => el.getAnimations().length);

test.describe('Swap', () => {
  test('on a phone the slide stays inside the page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (frames, options) {
        const slow = { ...(options as KeyframeAnimationOptions), duration: 900, easing: 'linear' };
        return animate.call(this, frames, slow);
      };
    });
    await full(page, 'review-screen');
    await page.evaluate(() => {
      const wide = window as unknown as { widest: number };
      wide.widest = 0;
      const look = () => {
        const main = document.querySelector('.part-app main')!;
        const canScroll = getComputedStyle(main).overflowX === 'auto';
        if (canScroll) wide.widest = Math.max(wide.widest, main.scrollWidth - main.clientWidth);
        requestAnimationFrame(look);
      };
      look();
    });
    await page.getByRole('button', { name: 'Reject', exact: true }).click();
    await expect(page.getByText('2 of 3')).toBeVisible();
    await page.waitForTimeout(700);
    await page.getByRole('button', { name: 'Next (J)' }).click();
    await expect(page.getByText('3 of 3')).toBeVisible();
    await expect(page.locator('.part-app main')).toHaveCSS('overflow-x', 'auto');
    expect(await page.evaluate(() => (window as unknown as { widest: number }).widest)).toBe(0);
  });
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

  test('record screen: to another record and back', async ({ page }) => {
    await full(page, 'record-screen');
    await page.getByRole('button', { name: /Second location/ }).click();
    await expect(page.getByRole('heading', { name: 'Second location' })).toBeFocused();
    await page.getByRole('button', { name: 'Back to Fern & Co renewal' }).click();
    await expect(page.getByRole('heading', { name: 'Fern & Co renewal' })).toBeFocused();
  });

  test('idea screen: a related idea and back, with the comment note', async ({ page }) => {
    const stage = await open(page, 'idea-screen');
    await expect(stage.getByText('Comments are public.')).toBeVisible();
    await stage.getByRole('button', { name: /Draw on a photo/ }).click();
    await expect(
      stage.getByRole('heading', { name: 'Draw on a photo of the fault' }),
    ).toBeFocused();
    await stage.getByRole('button', { name: 'Work offline on site' }).click();
    await expect(stage.getByRole('heading', { name: 'Work offline on site' })).toBeFocused();
  });

  test('person panel: a link inside opens, and back returns', async ({ page }) => {
    const stage = await open(page, 'person-panel');
    await stage.getByRole('button', { name: /Fern & Co/ }).click();
    await expect(stage.getByRole('heading', { name: 'Fern & Co' })).toBeFocused();
    await stage.getByRole('button', { name: 'Maya Okafor' }).first().click();
    await expect(stage.getByRole('heading', { name: 'Maya Okafor' })).toBeFocused();
  });

  test('inbox: a press moves the focus to the title, J keeps it in the list', async ({ page }) => {
    await full(page, 'inbox-screen');
    await page.getByRole('button', { name: /Lena Fischer/ }).click();
    await expect(page.getByRole('heading', { name: /pause a pass/ })).toBeFocused();
    await page.keyboard.press('j');
    await expect(page.locator('[data-row="t6"]')).toBeFocused();
    await expect(page.getByRole('heading', { name: /Calendar sync/ })).toBeVisible();
  });

  test('inbox: a new owner keeps the conversation open and in its place', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await full(page, 'inbox-screen');
    await page.getByRole('button', { name: 'All open', exact: true }).click();
    await page
      .getByRole('menuitem', { name: /Mine/ })
      .or(page.getByRole('menuitemradio', { name: /Mine/ }))
      .or(page.getByRole('menuitemcheckbox', { name: /Mine/ }))
      .click();
    await page.getByRole('button', { name: /Maya Okafor/ }).click();
    await page.getByRole('button', { name: /^Assign to/ }).click();
    await page.getByRole('option', { name: /Noor/ }).click();
    await expect(page.getByRole('heading', { name: /Booking export/ })).toBeVisible();
    await expect(page.locator('.part-inbox-rows li').first()).toContainText('Maya Okafor');
    await page.getByRole('button', { name: /Lena Fischer/ }).click();
    await expect(page.locator('.part-inbox-rows')).not.toContainText('Maya Okafor');
  });

  test('inbox: E closes and opens the next one', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await full(page, 'inbox-screen');
    await expect(page.getByRole('heading', { name: /Booking export/ })).toBeVisible();
    await page.keyboard.press('e');
    await expect(page.getByRole('heading', { name: /Charged twice/ })).toBeFocused();
    await expect(page.locator('.part-inbox-rows')).not.toContainText('Maya Okafor');
  });
});

test.describe('Working through a list', () => {
  test('review: a double click decides one, and the end says what was done', async ({ page }) => {
    const stage = await open(page, 'review-screen');
    const pay = stage.getByRole('button', { name: 'Pay', exact: true });
    await expect(stage.getByText('1 payment of $1,556, on Jan 21')).toBeVisible();
    await pay.dblclick();
    await expect(stage.getByText('2 of 3')).toBeVisible();
    await expect(stage.locator('.part-approval strong')).toHaveText('Pay Kestrel Supply $834');
    await expect(stage.locator('.part-approval strong')).toBeFocused();
    await page.waitForTimeout(450);
    await expect(stage.getByText('2 of 3')).toBeVisible();
    await pay.click();
    await expect(stage.getByText('Pay Northline Safety $540')).toBeVisible();
    await page.waitForTimeout(450);
    await pay.click();
    await expect(stage.getByText('3 approved, 0 rejected.')).toBeVisible();
    await page.waitForTimeout(450);
    await stage.getByRole('button', { name: 'Undo the last one' }).click();
    await expect(stage.locator('.part-approval strong')).toHaveText('Pay Northline Safety $540');
  });

  test('review: a new checker keeps the item open', async ({ page }) => {
    const stage = await open(page, 'review-screen');
    await stage.getByRole('button', { name: /^Checker/ }).click();
    await page.getByRole('option', { name: 'Noor Haddad' }).click();
    await expect(stage.getByRole('button', { name: 'Checker: Noor Haddad' })).toBeVisible();
    await expect(stage.getByText('1 of 3')).toBeVisible();
  });

  test('queue: a double click approves one row, and the end has a way back', async ({ page }) => {
    const stage = await open(page, 'queue-screen');
    await expect(stage.getByText('Approve pays that supplier')).toBeVisible();
    await stage.getByRole('button', { name: /^Approve Harbor/ }).dblclick();
    await expect(stage.getByRole('button', { name: /^Approve Kestrel/ })).toBeVisible();
    for (const name of ['Kestrel', 'Northline', 'Hallam']) {
      await page.waitForTimeout(450);
      await stage.getByRole('button', { name: new RegExp(`^Approve ${name}`) }).click();
    }
    await expect(stage.getByText('All done. 4 decided here.')).toBeVisible();
    await page.waitForTimeout(450);
    await stage
      .getByRole('button', { name: /^Undo Hallam.*/ })
      .first()
      .click();
    await expect(stage.getByRole('button', { name: /^Approve Hallam/ })).toBeVisible();
  });

  test('queue: the tabs and the filters are one line, also with a filter in use', async ({
    page,
  }) => {
    for (const width of [820, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await full(page, 'queue-screen');
      const tabs = page.getByRole('tablist');
      const bar = page.getByRole('group', { name: 'Filters' });
      await bar.getByRole('button', { name: 'Filter', exact: true }).click();
      await page.getByRole('menuitem', { name: 'Site' }).click();
      await page
        .getByRole('menuitem', { name: 'Dayton' })
        .or(page.getByRole('menuitemcheckbox', { name: 'Dayton' }))
        .click();
      await page.keyboard.press('Escape');
      await expect(bar.getByRole('button', { name: 'Site Dayton' })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Approve / })).toHaveCount(2);
      const [left, right] = [(await tabs.boundingBox())!, (await bar.boundingBox())!];
      expect(left.x + left.width).toBeLessThanOrEqual(right.x);
      expect(Math.abs(left.y + left.height / 2 - right.y - right.height / 2)).toBeLessThan(4);
      expect(right.height).toBeLessThan(48);
    }
  });

  test('queue: wide tabs leave the search and the Filter button their room', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 800 });
    await full(page, 'queue-screen');
    await page.getByRole('tab').evaluateAll((tabs) => {
      for (const tab of tabs) tab.style.minWidth = '260px';
    });
    const bar = page.getByRole('group', { name: 'Filters' });
    await bar.getByRole('button', { name: 'Filter', exact: true }).click({ timeout: 2000 });
    await expect(page.getByRole('menuitem', { name: 'Site' })).toBeVisible();
    const [strip, right] = [
      (await page.locator('.part-queue-bar .part-tabs').boundingBox())!,
      (await bar.boundingBox())!,
    ];
    expect(strip.x + strip.width).toBeLessThanOrEqual(right.x);
    expect(right.width).toBeGreaterThanOrEqual(320);
  });

  test('queue: by keyboard the next one takes the focus', async ({ page }) => {
    const stage = await open(page, 'queue-screen');
    await stage.getByRole('button', { name: /^Approve Harbor/ }).press('Enter');
    await expect(stage.getByRole('button', { name: /^Kestrel Supply/ })).toBeFocused();
  });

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

  test('record: the history and the details end together', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await full(page, 'record-screen');
    await expect(page.getByRole('textbox', { name: 'Add a task' })).toBeVisible();
    const ends = await page.evaluate(() =>
      ['.part-record-work', '.part-record-details'].map(
        (side) => document.querySelector(side)!.lastElementChild!.getBoundingClientRect().bottom,
      ),
    );
    expect(Math.abs(ends[0]! - ends[1]!)).toBeLessThanOrEqual(48);
  });

  test('record: a due task goes to the top, and a long title stays inside', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await full(page, 'record-screen');
    const next = page.locator('.part-next');
    await expect(next).toContainText('Send the data terms to Ngozi');
    await next.getByRole('button', { name: 'Mark done' }).click();
    await expect(next).toContainText('Call Maya about the two stages');
    await page.getByRole('textbox', { name: 'Add a task' }).fill(`${'x'.repeat(120)} today`);
    await page.keyboard.press('Enter');
    await expect(next).toContainText('xxxx');
    const main = page.locator('.part-app main');
    expect(await main.evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0);
  });

  test('the activity has a filter only when it is longer than what shows', async ({ page }) => {
    let stage = await open(page, 'activity-timeline');
    const filter = stage.getByRole('group', { name: 'Show', exact: true });
    await filter.getByRole('button', { name: /^Calls/ }).click();
    await expect(stage.locator('.part-history ol > li[data-kind]')).toHaveCount(1);
    await filter.getByRole('button', { name: 'All', exact: true }).click();
    await expect(stage.locator('.part-history ol > li[data-kind]')).toHaveCount(4);
    stage = await open(page, 'record-screen');
    await expect(stage.locator('.part-history li').first()).toBeVisible();
    await expect(stage.getByRole('group', { name: 'Show', exact: true })).toHaveCount(0);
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

test('roadmap: a shipped card is in its new column, and the counts follow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const stage = await open(page, 'roadmap-screen', 1);
  const column = (name: string) => stage.getByRole('region', { name });
  await stage.getByRole('button', { name: 'Ship the next one' }).click();
  await expect(column('Shipped').getByRole('listitem').first()).toContainText('Work offline');
  await expect(column('Shipped').locator('header > span')).toHaveText('3');
  await expect(column('In progress').locator('header > span')).toHaveText('1');
  await expect(column('In progress')).not.toContainText('Work offline');
});

test.describe('On a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  test('inbox opens from the right and goes back', async ({ page }) => {
    await full(page, 'inbox-screen');
    await page.getByRole('button', { name: /Lena Fischer/ }).tap();
    const view = page.locator('.part-inbox article .part-swap-view');
    const [first] = await view.evaluate((el) =>
      (el.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes(),
    );
    expect(first!.transform).toBe('translateX(24px)');
    await page.getByRole('button', { name: 'Back to the list' }).tap();
    expect(await animations(page.locator('.part-inbox-list'))).toBe(1);
  });
});
