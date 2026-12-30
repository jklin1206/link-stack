import { expect, test, type Locator, type Page } from '@playwright/test';

const open = async (page: Page, id: string, at = 0) => {
  await page.goto(`/#${id}`);
  const stage = page.locator('.stage').nth(at);
  await stage.scrollIntoViewIfNeeded();
  return stage;
};
const boxOf = async (what: Locator) => (await what.boundingBox())!;
const moving = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((each) => each.id === 'part-glide')
      .map((each) => Number(each.effect!.getComputedTiming().endTime)),
  );
const loops = (stage: Locator) =>
  stage.evaluate(
    (box) =>
      box
        .getAnimations({ subtree: true })
        .filter((each) => each.effect!.getComputedTiming().iterations === Infinity).length,
  );

test.describe('Lens', () => {
  test('follows the mouse, has an edge, and Escape closes it', async ({ page }) => {
    const stage = await open(page, 'lens');
    const view = stage.getByRole('group', { name: 'Invoice 20418' });
    const glass = stage.locator('.part-lens-glass');
    const { x, y, width } = await boxOf(view);
    await expect(stage.getByRole('button', { name: 'Magnify' })).toBeHidden();
    await page.mouse.move(x + width / 2, y + 100);
    await expect(glass).toHaveCSS('opacity', '1');
    expect(await glass.evaluate((el) => getComputedStyle(el).boxShadow)).toContain('0px 1.5px');
    const first = await boxOf(glass);
    expect(first.x + first.width / 2).toBeCloseTo(x + width / 2, 0);
    await page.mouse.move(x + width / 2 + 40, y + 100);
    await expect.poll(async () => (await boxOf(glass)).x).toBeCloseTo(first.x + 40, 0);
    await page.keyboard.press('Escape');
    await expect(glass).toHaveCount(0);
    await page.mouse.move(x + width / 2, y + 90);
    await expect(glass).toHaveCount(0);
    await page.mouse.move(5, 5);
    await page.mouse.move(x + 1, y + 1);
    await expect(glass).toHaveCSS('opacity', '1');
    const corner = await boxOf(glass);
    expect(corner.x).toBeGreaterThanOrEqual(x - 1);
    expect(corner.y).toBeGreaterThanOrEqual(y - 1);
    await page.mouse.move(5, 5);
    await expect(glass).toHaveCount(0);
  });
  test('opens with the focus and moves with the arrows', async ({ page }) => {
    const stage = await open(page, 'lens');
    const view = stage.getByRole('group', { name: 'Invoice 20418' });
    const glass = stage.locator('.part-lens-glass');
    for (let tabs = 0; tabs < 200; tabs++) {
      await page.keyboard.press('Tab');
      if (await view.evaluate((el) => el === document.activeElement)) break;
    }
    await expect(view).toBeFocused();
    await expect(glass).toBeVisible();
    const before = await boxOf(glass);
    for (let times = 0; times < 4; times++) await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await boxOf(glass)).x).toBeGreaterThan(before.x + 30);
    await page.keyboard.press('Escape');
    await expect(glass).toHaveCount(0);
    await page.keyboard.press('ArrowDown');
    await expect(glass).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(glass).toHaveCount(0);
  });
  test.describe('by finger', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
    test('a button turns it on, and it stands above the finger', async ({ page }) => {
      const stage = await open(page, 'lens');
      const view = stage.getByRole('group', { name: 'Invoice 20418' });
      const button = stage.getByRole('button', { name: 'Magnify' });
      const glass = stage.locator('.part-lens-glass');
      const { x, y } = await boxOf(view);
      await page.touchscreen.tap(x + 200, y + 150);
      await expect(glass).toHaveCount(0);
      await button.tap();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await page.touchscreen.tap(x + 200, y + 150);
      await expect
        .poll(async () => {
          const box = await boxOf(glass);
          return box.y + box.height;
        })
        .toBeLessThan(y + 150);
      await button.tap();
      await expect(glass).toHaveCount(0);
      await page.goto('/test/states.html?state=lens');
      await page.getByRole('button', { name: 'Magnify' }).tap();
      const top = await boxOf(page.getByRole('group', { name: 'Invoice 20418' }));
      const finger = top.x + top.width / 2;
      await page.touchscreen.tap(finger, top.y + 60);
      const beside = async () => {
        const box = await boxOf(page.locator('.part-lens-glass'));
        return box.y >= -1 && (box.x >= finger + 20 || box.x + box.width <= finger - 20);
      };
      await expect.poll(beside).toBe(true);
    });
  });
});

test.describe('Settle in', () => {
  test('every row can be read from the first frame, and all is still within 300 ms', async ({
    page,
  }) => {
    const stage = await open(page, 'settle-in');
    await page.evaluate(() => {
      const seen = { least: 1, ends: [] as number[] };
      Object.assign(window, { seen });
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...from) {
        const made = animate.apply(this, from);
        if (this.closest('.part-settle-in')) {
          seen.least = Math.min(seen.least, Number(getComputedStyle(this).opacity));
          seen.ends.push(Number(made.effect!.getComputedTiming().endTime));
        }
        return made;
      };
    });
    await stage.getByRole('button', { name: 'Load again' }).click();
    await expect(stage.getByRole('list', { name: 'Suppliers' })).toBeHidden();
    await expect(stage.getByRole('listitem')).toHaveCount(4);
    const seen = await page.evaluate(
      () => (window as unknown as { seen: { least: number; ends: number[] } }).seen,
    );
    expect(seen.ends.length).toBeGreaterThanOrEqual(4);
    expect(Math.max(...seen.ends)).toBeLessThanOrEqual(300);
    expect(seen.least).toBeGreaterThanOrEqual(0.5);
  });
  test('after a key the rows are just there', async ({ page }) => {
    const stage = await open(page, 'settle-in');
    await stage.getByRole('button', { name: 'Load again' }).press('Enter');
    await expect(stage.getByRole('list', { name: 'Suppliers' })).toBeHidden();
    await expect(stage.getByRole('listitem')).toHaveCount(4);
    expect(await moving(page)).toEqual([]);
  });
});

test.describe('Source flow', () => {
  test('light runs only while a source works, and the words say it', async ({ page }) => {
    const stage = await open(page, 'source-flow');
    await expect(stage.getByRole('listitem').first()).toContainText('Reading 12 of 40');
    expect(await loops(stage)).toBe(1);
    await stage.getByRole('button', { name: 'Stop reading' }).click();
    expect(await loops(stage)).toBe(0);
    await expect(stage.getByRole('listitem').first()).toContainText('Read 1 minute ago');
  });
  test('the lines start at the sources and end at the app', async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const stage = await open(page, 'source-flow');
      const lines = await boxOf(stage.locator('.part-lines'));
      const source = await boxOf(stage.locator('li > div').first());
      const to = await boxOf(stage.locator('.part-to'));
      expect(lines.x).toBeCloseTo(source.x + source.width, 0);
      expect(lines.x + lines.width).toBeCloseTo(to.x, 0);
      expect(lines.width).toBeGreaterThanOrEqual(40);
    }
  });
});

test.describe('Theme button', () => {
  test('the new theme spreads within 300 ms, and a second press goes back', async ({ page }) => {
    const stage = await open(page, 'theme-button');
    const theme = stage.locator('[data-part-theme]');
    await page.evaluate(() => {
      const times: number[] = [];
      Object.assign(window, { times });
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...from) {
        const made = animate.apply(this, from);
        if ((from[1] as KeyframeAnimationOptions).pseudoElement)
          times.push(Number(made.effect!.getComputedTiming().endTime));
        return made;
      };
    });
    await stage.getByRole('button', { name: 'Use the dark theme' }).click();
    await expect(theme).toHaveAttribute('data-part-theme', 'dark');
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { times: number[] }).times))
      .toEqual([280]);
    await stage.getByRole('button', { name: 'Use the light theme' }).click();
    await expect(theme).toHaveAttribute('data-part-theme', 'light');
    await expect(page.locator('html')).not.toHaveAttribute('data-part-theme-turn');
  });
  test('two quick presses end on the second one', async ({ page }) => {
    const stage = await open(page, 'theme-button');
    await stage.getByRole('button').evaluate(async (button: HTMLElement) => {
      button.click();
      await new Promise((done) => setTimeout(done, 80));
      button.click();
    });
    await expect(page.locator('html')).not.toHaveAttribute('data-part-theme-turn');
    await expect(stage.locator('[data-part-theme]')).toHaveAttribute('data-part-theme', 'light');
  });
  test('a real press during the change is not lost', async ({ page }) => {
    const stage = await open(page, 'theme-button');
    const { x, y } = await boxOf(stage.getByRole('button'));
    await page.mouse.click(x + 16, y + 16);
    await page.waitForTimeout(120);
    await page.mouse.click(x + 16, y + 16, { delay: 40 });
    await page.waitForTimeout(500);
    await expect(stage.locator('[data-part-theme]')).toHaveAttribute('data-part-theme', 'light');
  });
  test('three quick presses all count, and one that slides onto a button does not press it', async ({
    page,
  }) => {
    const stage = await open(page, 'theme-button');
    const theme = stage.locator('[data-part-theme]');
    const { x, y } = await boxOf(stage.getByRole('button'));
    for (let times = 0; times < 3; times++) {
      await page.mouse.click(x + 16, y + 16, { delay: 30 });
      await page.waitForTimeout(150);
    }
    await expect(theme).toHaveAttribute('data-part-theme', 'dark');
    await expect(page.locator('html')).not.toHaveAttribute('data-part-theme-turn');
    await page.mouse.click(x + 16, y + 16);
    await page.waitForTimeout(100);
    await page.mouse.move(x - 60, y + 16);
    await page.mouse.down();
    await page.waitForTimeout(60);
    await page.mouse.move(x + 16, y + 16);
    await page.mouse.up();
    await page.waitForTimeout(400);
    await expect(theme).toHaveAttribute('data-part-theme', 'light');
  });
  test('a key changes it at once', async ({ page }) => {
    const stage = await open(page, 'theme-button');
    await stage.getByRole('button').press('Enter');
    expect(await page.locator('html').getAttribute('data-part-theme-turn')).toBeNull();
    await expect(stage.locator('[data-part-theme]')).toHaveAttribute('data-part-theme', 'dark');
    await expect(stage.getByRole('button', { name: 'Use the light theme' })).toBeFocused();
  });
});

test.describe('Activity feed, live', () => {
  test('a new row comes in on top, and the others make room', async ({ page }) => {
    const stage = await open(page, 'activity-feed', 1);
    await stage.getByRole('button', { name: 'Let something happen' }).click();
    const times = await moving(page);
    expect(times.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...times)).toBeLessThanOrEqual(300);
    await expect(stage.locator('[data-row]:not(.part-activity-day)')).toHaveCount(4);
    await expect(stage.locator('[data-row]:not(.part-activity-day)').first()).toContainText(
      'sent Order 4472',
    );
  });
  test('new rows wait while the pointer is in it', async ({ page }) => {
    const stage = await open(page, 'activity-feed', 1);
    const rows = stage.locator('[data-row]:not(.part-activity-day)');
    await rows.first().hover();
    const place = await boxOf(rows.first());
    await stage
      .getByRole('button', { name: 'Let something happen' })
      .evaluate((button: HTMLElement) => button.click());
    const show = stage.getByRole('button', { name: 'Show 1 new' });
    await expect(show).toBeVisible();
    await expect(rows).toHaveCount(3);
    expect(await boxOf(rows.first())).toEqual(place);
    await show.click();
    await expect(rows).toHaveCount(4);
    await stage
      .getByRole('button', { name: 'Let something happen' })
      .evaluate((button: HTMLElement) => button.click());
    await expect(rows).toHaveCount(4);
    await page.mouse.move(2, 2);
    await expect(rows).toHaveCount(5);
  });
});

test('activity feed, live: showing new rows by key keeps the focus, and rows flow again after', async ({
  page,
}) => {
  const stage = await open(page, 'activity-feed', 1);
  const rows = stage.locator('[data-row]:not(.part-activity-day)');
  const add = stage.getByRole('button', { name: 'Let something happen' });
  await add.focus();
  await rows.first().hover();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(stage.getByRole('button', { name: 'Show 1 new' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(rows).toHaveCount(4);
  await expect(stage.getByRole('log')).toBeFocused();
  await page.mouse.move(2, 2);
  await add.click();
  await expect(rows).toHaveCount(5);
});

test('activity feed, live: a full feed moves each row and heading once, and holds under the pointer', async ({
  page,
}) => {
  await page.goto('/test/states.html?state=feed-capped');
  const feed = page.getByRole('log');
  const topOf = (text: string) =>
    feed.locator('[data-row]', { hasText: text }).evaluate((el) => el.getBoundingClientRect().top);
  const before = await topOf('row c');
  const at = await page.evaluate(() => {
    (document.querySelector('[data-next]') as HTMLElement).click();
    return new Promise<number>((done) =>
      setTimeout(() => {
        for (const each of document.getAnimations()) {
          each.pause();
          each.currentTime = 0;
        }
        const row = [...document.querySelectorAll('[data-row]')].find((el) =>
          el.textContent.includes('row c'),
        )!;
        done(row.getBoundingClientRect().top);
      }),
    );
  });
  expect(Math.abs(at - before)).toBeLessThan(2);
  await page.reload();
  await feed.getByText('row a').hover();
  const still = await topOf('row c');
  await page.locator('[data-next]').evaluate((button: HTMLElement) => button.click());
  await expect(feed.getByRole('button', { name: 'Show 1 new' })).toBeVisible();
  await expect(feed.getByText('row e')).toBeVisible();
  expect(await topOf('row c')).toBe(still);
});

test('tree: a folder opens with its own icon, and the rows below glide', async ({ page }) => {
  const stage = await open(page, 'tree', 1);
  const quotes = stage.getByRole('treeitem', { name: 'Quotes' });
  const icon = () => quotes.locator('.part-icon').nth(1).innerHTML();
  const opened = await icon();
  await quotes.click();
  const times = await moving(page);
  expect(times.length).toBeGreaterThan(0);
  expect(Math.max(...times)).toBeLessThanOrEqual(300);
  expect(await icon()).not.toBe(opened);
  await expect(stage.getByRole('treeitem', { name: 'Quote 2041.pdf' })).toHaveCount(0);
  await quotes.press('ArrowRight');
  await expect(stage.getByRole('treeitem', { name: 'Quote 2041.pdf' })).toBeVisible();
});

test('avatar group: each circle is a link with a name, and no initials are covered', async ({
  page,
}) => {
  const stage = await open(page, 'avatar-group', 1);
  await expect(stage.getByRole('link')).toHaveCount(4);
  await stage.getByRole('button', { name: '6 more: Noor Aziz, Max Lind, 4 more' }).click();
  await expect(page.locator('.part-tooltip')).toHaveText('Noor Aziz, Max Lind, 4 more');
  await page.keyboard.press('Escape');
  await stage.getByRole('link', { name: 'Lee Park' }).hover();
  await expect(page.locator('.part-tooltip')).toHaveText('Lee Park');
  const covered = await stage.locator('li').evaluateAll((items) =>
    items.slice(0, -1).filter((item, at) => {
      const words = document.createRange();
      words.selectNodeContents(item.querySelector('.part-avatar')!);
      const ring = 2;
      return (
        words.getBoundingClientRect().right > items[at + 1]!.getBoundingClientRect().left - ring
      );
    }),
  );
  expect(covered).toHaveLength(0);
});

test('thinking: the words shine only while they are there', async ({ page }) => {
  const stage = await open(page, 'thinking', 1);
  await expect(stage.getByRole('status')).toHaveText('Reading quote 12 of 40');
  expect(await loops(stage)).toBe(1);
});

test('progress ring: the large one follows the value to the end', async ({ page }) => {
  const stage = await open(page, 'progress-ring', 1);
  const ring = stage.getByRole('progressbar');
  for (let times = 0; times < 5; times++)
    await stage.getByRole('button', { name: 'Read 240 more' }).click();
  await expect(ring).toHaveAttribute('aria-valuetext', '100%');
  await expect(ring.locator('circle').first()).toHaveCSS('opacity', '0');
  await stage.getByRole('button', { name: 'Start again' }).click();
  await expect(ring).toHaveText('0%');
});

test('empty state: dots only when asked', async ({ page }) => {
  const stage = await open(page, 'empty-state');
  await expect(stage.locator('[data-dots]')).toHaveCount(0);
  await expect(page.locator('.stage').nth(4).locator('[data-dots]')).toBeVisible();
});

test.describe('Reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  for (const [id, at] of [
    ['thinking', 1],
    ['source-flow', 0],
  ] as const) {
    test(`${id}: nothing loops, and the words stay`, async ({ page }) => {
      const stage = await open(page, id, at);
      await expect(stage.getByText(/Reading/).first()).toBeVisible();
      expect(await loops(stage)).toBe(0);
    });
  }
  test('the feed, the tree and the theme change at once', async ({ page }) => {
    let stage = await open(page, 'activity-feed', 1);
    await stage.getByRole('button', { name: 'Let something happen' }).click();
    expect(await moving(page)).toEqual([]);
    stage = await open(page, 'tree', 1);
    await stage.getByRole('treeitem', { name: 'Quotes' }).click();
    expect(await moving(page)).toEqual([]);
    stage = await open(page, 'theme-button');
    await stage.getByRole('button').click();
    expect(await page.locator('html').getAttribute('data-part-theme-turn')).toBeNull();
  });
});

test.describe('Scroll box', () => {
  test('the blur is there while more is below, and gone at the end', async ({ page }) => {
    const stage = await open(page, 'scroll-box');
    const list = stage.getByRole('region', { name: 'Suppliers' });
    const blur = stage.locator('.part-blur');
    await expect(blur).toHaveCSS('height', '64px');
    await expect(blur).toHaveCSS('pointer-events', 'none');
    await list.evaluate((el) => el.scrollTo(0, el.scrollHeight - el.clientHeight - 20));
    await expect(blur).toHaveCSS('height', '20px');
    await list.focus();
    await page.keyboard.press('End');
    await expect(blur).toHaveCSS('height', '0px');
  });
  test('a low box keeps the focused row whole', async ({ page }) => {
    const stage = await open(page, 'scroll-box');
    const list = stage.getByRole('region', { name: 'Suppliers' });
    await list.evaluate((el) => {
      el.style.maxHeight = '90px';
      for (const row of el.querySelectorAll('li')) row.tabIndex = 0;
    });
    expect(await list.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await list.focus();
    for (let at = 0; at < 6; at++) {
      await page.keyboard.press('Tab');
      await expect(async () => {
        const row = await boxOf(list.locator('li').nth(at));
        const box = await boxOf(list);
        const blur = await boxOf(stage.locator('.part-blur'));
        expect(row.y).toBeGreaterThanOrEqual(box.y);
        expect(row.y + row.height).toBeLessThanOrEqual(blur.y + 1);
      }).toPass({ timeout: 2000 });
    }
  });
  test('a list that fits has no blur and no stop for the keyboard', async ({ page }) => {
    const stage = await open(page, 'scroll-box');
    const list = stage.getByRole('region', { name: 'Suppliers' });
    await expect(list).toHaveAttribute('tabindex', '0');
    await list.evaluate((el) =>
      el.querySelectorAll('li').forEach((row, at) => at > 1 && row.remove()),
    );
    await expect(stage.locator('.part-blur')).toHaveCSS('height', '0px');
    await expect(list).not.toHaveAttribute('tabindex');
  });
});

test('Reading bar: fills with the scroll of its box', async ({ page }) => {
  const stage = await open(page, 'reading-bar');
  const share = () =>
    stage
      .locator('.part-reading-bar i')
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  const box = stage.getByRole('region', { name: 'Supply agreement' });
  expect(await share()).toBe(0);
  await box.evaluate((el) => el.scrollTo(0, (el.scrollHeight - el.clientHeight) / 2));
  await expect.poll(share).toBeCloseTo(0.5, 1);
  await box.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect.poll(share).toBeCloseTo(1, 1);
});

const meets = async (all: Locator) => {
  const boxes = await Promise.all((await all.all()).map(boxOf));
  return boxes.some((a, at) =>
    boxes
      .slice(at + 1)
      .some(
        (b) =>
          a.x < b.x + b.width &&
          b.x < a.x + a.width &&
          a.y < b.y + b.height &&
          b.y < a.y + a.height,
      ),
  );
};
test('Reading bar: follows content and a box that come later', async ({ page }) => {
  const stage = await open(page, 'reading-bar');
  const share = () =>
    stage
      .locator('.part-reading-bar i')
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  const box = stage.getByRole('region', { name: 'Supply agreement' });
  await box.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await expect.poll(share).toBeCloseTo(1, 1);
  await box.evaluate((el) => {
    const more = document.createElement('div');
    more.style.height = `${el.scrollHeight - el.clientHeight}px`;
    el.append(more);
  });
  await expect.poll(share).toBeCloseTo(0.5, 1);
});

test.describe('Place map', () => {
  test('names stand on the map when they fit, and under it when they do not', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    const stage = await open(page, 'place-map');
    const map = stage.getByRole('region', { name: 'Where the shipments are' });
    await expect(map).toHaveAttribute('data-named', '');
    expect(await meets(map.locator('li p'))).toBe(false);
    await page.setViewportSize({ width: 390, height: 800 });
    await expect(map).not.toHaveAttribute('data-named');
    await expect(map.locator('.part-map i')).toHaveText(['1', '2', '3', '4']);
    await expect(map.getByRole('listitem')).toHaveText([
      /Chicago.*12/,
      /Rotterdam.*7/,
      /Shanghai.*4/,
      /São Paulo.*2/,
    ]);
    await expect(map.locator('li strong').first()).toHaveCSS('font-size', '13px');
  });
  test('names find new room when their size changes', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    const stage = await open(page, 'place-map');
    const map = stage.getByRole('region');
    await expect(map).toHaveAttribute('data-named', '');
    await map.evaluate((el) => (el.style.letterSpacing = '12px'));
    await expect(map).not.toHaveAttribute('data-named');
  });
  test('places close together share a number', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const stage = await open(page, 'place-map', 1);
    await expect(stage.locator('.part-map i')).toHaveText(['1', '2', '3']);
    await expect(stage.locator('li > span')).toHaveText(['1', '1', '2', '2', '2', '3']);
    expect(await meets(stage.locator('.part-map i'))).toBe(false);
  });
});

test.describe('Video card', () => {
  test('loads the video after the press, and stops it with the dialog', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (each) => asked.push(each.url()));
    const stage = await open(page, 'video-card');
    const card = stage.getByRole('button', { name: 'Play Approve invoices from the queue' });
    await expect(card).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(asked.some((url) => url.endsWith('.mp4'))).toBe(false);
    await card.focus();
    await page.keyboard.press('Enter');
    const video = page.getByRole('dialog').locator('video');
    await expect(video).toBeVisible();
    await expect.poll(() => asked.some((url) => url.endsWith('.mp4'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.locator('video')).toHaveCount(0);
    await expect(card).toBeFocused();
  });
  test('says when the video does not load', async ({ page }) => {
    await page.route('**/*.mp4', (route) => route.abort());
    const stage = await open(page, 'video-card');
    await stage.getByRole('button').click();
    await expect(page.getByText('The video did not load.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeFocused();
    await page.unroute('**/*.mp4');
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('video')).toBeFocused();
  });
  test('fits a low window, and a long word does not widen the card', async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 320 });
    const stage = await open(page, 'video-card');
    const card = stage.getByRole('button');
    const words = card.locator('strong');
    await words.evaluate((el) => el.append('W'.repeat(90)));
    expect(await words.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await card.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('video')).toBeInViewport({ ratio: 1 });
    await dialog.locator('h2').evaluate((el) => el.append(' and a long title'.repeat(9)));
    await expect(dialog.locator('video')).toBeInViewport({ ratio: 1 });
  });
});

/** Whether each point of the window has the color of a focus ring, read from a picture of it. */
const onRing = async (page: Page, points: { x: number; y: number }[]) => {
  const picture = (await page.screenshot()).toString('base64');
  return page.evaluate(
    async ([source, spots]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${source}`;
      await image.decode();
      const sheet = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
      sheet.drawImage(image, 0, 0);
      return spots.map(({ x, y }) => {
        const [red, green, blue] = sheet.getImageData(x, y, 1, 1).data;
        return red! < 130 && green! < 165 && blue! > 200;
      });
    },
    [picture, points] as const,
  );
};
/** Points on the four sides, `out` px outside the box, clear of its corners. */
const sides = ({ x, y, width, height }: Awaited<ReturnType<typeof boxOf>>, out: number) =>
  [0.3, 0.5, 0.7].flatMap((at) => [
    { x: Math.floor(x + width * at), y: Math.floor(y - out) },
    { x: Math.floor(x + width * at), y: Math.floor(y + height + out) },
    { x: Math.floor(x - out), y: Math.floor(y + height * at) },
    { x: Math.floor(x + width + out), y: Math.floor(y + height * at) },
  ]);
const whole = Array(12).fill(true);

test.describe('Scroll box, focus rings', () => {
  for (const place of ['flush', 'clipped', 'padded'])
    for (const rows of ['', '&rows'])
      test(`${place}${rows}: every ring is whole and clear of the words`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 600 });
        await page.goto(`/test/states.html?state=rings&in=${place}${rows}`);
        await page.addStyleTag({ content: 'body { margin: 0 !important; padding: 0 !important }' });
        const box = page.getByRole('region', { name: 'Rings' });
        await page.keyboard.press('Tab');
        await expect(box).toBeFocused();
        const frame = await boxOf(box);
        expect(await onRing(page, sides(frame, -1))).toEqual(whole);
        const words = await boxOf(page.getByRole('link', { name: 'First link' }));
        expect(words.x - frame.x).toBeGreaterThanOrEqual(4);

        const count = await box.locator('a, button').count();
        for (let at = 0; at < count; at++) {
          await page.keyboard.press('Tab');
          const thing = box.locator('a, button').nth(at);
          await expect(thing).toBeFocused();
          const name = await thing.textContent();
          expect(await onRing(page, sides(await boxOf(thing), 3)), name!).toEqual(whole);
        }
        expect(
          await page.evaluate(() => {
            scrollTo(99, 0);
            return scrollX;
          }),
        ).toBe(0);
        expect(await box.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      });
});

test('Source flow: a long name without spaces stays on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/test/states.html?state=flow-long');
  await expect(page.getByText('Procurement_and_supplier_workspace')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

for (const order of ['newest', 'oldest'])
  test(`activity feed, live: older rows show at once, ${order} first`, async ({ page }) => {
    await page.goto(`/test/states.html?state=feed-older&order=${order}`);
    const feed = page.getByRole('log');
    const names = async () => {
      const all = (await feed.locator('.part-did').allTextContents()).map((each) => each.at(-1));
      return (order === 'newest' ? all : all.reverse()).join('');
    };
    await feed.getByText('row a').hover();
    const press = (name: string) =>
      page.getByRole('button', { name, exact: true }).evaluate((el: HTMLElement) => el.click());
    await press('Older');
    await expect.poll(names).toBe('abcdef');
    await expect(feed.getByRole('button')).toHaveCount(0);
    await press('Newer');
    await expect(feed.getByRole('button', { name: 'Show 1 new' })).toBeVisible();
    expect(await names()).toBe('abcdef');
    await page.mouse.move(2, 2);
    await expect.poll(names).toBe('nabcdef');
  });
test('activity feed, live: older and new rows at once, only the new one waits', async ({
  page,
}) => {
  await page.goto('/test/states.html?state=feed-older');
  const feed = page.getByRole('log');
  await feed.getByText('row a').hover();
  await page.getByRole('button', { name: 'Newer' }).evaluate((el: HTMLElement) => el.click());
  await expect(feed.getByRole('button', { name: 'Show 1 new' })).toBeVisible();
  await expect(feed.locator('.part-did')).toHaveText(
    ['a', 'b', 'c', 'd', 'e', 'f'].map((each) => `row ${each}`),
  );
});
test('Theme button: the example starts from the theme around it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  const stage = await open(page, 'theme-button');
  await expect(stage.getByRole('button', { name: 'Use the light theme' })).toBeVisible();
});

for (const state of ['bar-passing', 'bar-passing-page'])
  test(`${state}: a reading bar that goes away later throws nothing`, async ({ page }) => {
    const faults: string[] = [];
    page.on('pageerror', (each) => faults.push(each.message));
    await page.goto(`/test/states.html?state=${state}`);
    await page.getByRole('button', { name: 'Come and go' }).click();
    await expect(page.locator('output')).toHaveText('120', { timeout: 8000 });
    expect(faults).toEqual([]);
  });

test('Video card: Escape closes it from the controls of the player, but not out of full screen', async ({
  page,
}) => {
  const stage = await open(page, 'video-card');
  const card = stage.getByRole('button', { name: /^Play/ });
  const video = page.locator('video');
  const inControls = () =>
    video.evaluate((el) => document.activeElement === el && !el.matches(':focus'));
  const start = async () => {
    await card.click();
    await expect
      .poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime))
      .toBeGreaterThan(0);
  };
  const ways = {
    tab: async () => {
      await video.focus();
      await page.keyboard.press('Tab');
    },
    press: async () => {
      const { x, y, width, height } = await boxOf(video);
      await page.mouse.click(x + width / 2, y + height - 20);
    },
  };
  for (const way of Object.values(ways)) {
    await start();
    await way();
    await expect.poll(inControls).toBe(true);
    await page.keyboard.press('Escape');
    await expect(video).toHaveCount(0);
    await expect(card).toBeFocused();
  }

  await start();
  await video.evaluate((el: HTMLVideoElement) => el.requestFullscreen());
  for (let press = 0; press < 2; press++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await expect(page.getByRole('dialog')).toBeVisible();
  }
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
  await ways.tab();
  await expect.poll(inControls).toBe(true);
  await page.keyboard.press('Escape');
  await expect(video).toHaveCount(0);
});

test('Video card: with an embed, Close is in view and comes after the frame', async ({ page }) => {
  await page.route('http://video.test/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<button>Pause</button>' }),
  );
  for (const [width, height] of [
    [1200, 800],
    [390, 700],
    [667, 320],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/test/states.html?state=video-embed');
    await page.getByRole('button', { name: /^Play/ }).click();
    const close = page.getByRole('button', { name: 'Close' });
    await expect(close).toBeInViewport({ ratio: 1 });
    await page.frameLocator('iframe').getByRole('button', { name: 'Pause' }).focus();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await expect(close).toBeInViewport({ ratio: 1 });
  }
});

const step = (page: Page) =>
  page.getByRole('button', { name: 'Step' }).evaluate((el: HTMLElement) => el.click());
for (const steps of ['midnight', 'gap'])
  test(`activity feed, live: an older day lands below, ${steps}`, async ({ page }) => {
    await page.goto(`/test/states.html?state=feed-steps&steps=${steps}`);
    const feed = page.getByRole('log');
    await feed.getByText('row c').hover();
    await step(page);
    await expect(feed.getByRole('button', { name: 'Show 1 new' })).toBeVisible();
    await expect(feed.getByRole('heading')).toHaveText(['Today', 'Monday']);
    await expect(feed.locator('.part-did')).toHaveText(['row c', 'row b', 'row z', 'row y']);
  });
test('activity feed, live: it lets go when the row under the pointer went away', async ({
  page,
}) => {
  await page.goto('/test/states.html?state=feed-steps&steps=last');
  const feed = page.getByRole('log');
  const row = await boxOf(feed.getByText('row b'));
  await page.mouse.move(row.x + 5, row.y + 5);
  await step(page);
  await expect(feed.locator('li', { hasText: 'row b' })).toHaveCount(0);
  await page.mouse.move(row.x + 5, row.y + 120, { steps: 4 });
  await step(page);
  await expect(feed.locator('.part-did')).toHaveText(['row d', 'row c']);
  await expect(feed.getByRole('button')).toHaveCount(0);
});
test('activity feed, live: an empty feed holds nothing back', async ({ page }) => {
  await page.goto('/test/states.html?state=feed-steps&steps=empty');
  const feed = page.getByRole('log');
  await feed.getByText('row c').hover();
  await step(page);
  await expect(feed.locator('.part-did')).toHaveCount(0);
  await step(page);
  await expect(feed.locator('.part-did')).toHaveText(['row e', 'row d']);
});
test('activity feed, live: a new row shows only once there is room for it', async ({ page }) => {
  await page.goto('/test/states.html?state=feed-steps&steps=gap');
  await step(page);
  const overlaps = await page.evaluate(() => {
    const rows = [...document.querySelectorAll<HTMLElement>('[role=log] li')];
    const all = document.getAnimations().filter(({ id }) => id === 'part-glide');
    for (const each of all) each.pause();
    const rowOf = (text: string) => rows.find((row) => row.textContent.includes(text))!;
    const [fresh, below] = [rowOf('row d'), rowOf('row c')];
    return [0, 40, 80, 120, 160, 180, 200, 260].map((at) => {
      for (const each of all) each.currentTime = at;
      const over = fresh.getBoundingClientRect().bottom - below.getBoundingClientRect().top;
      return Number(getComputedStyle(fresh).opacity) > 0.05 && over > 8;
    });
  });
  expect(overlaps).toEqual(Array(8).fill(false));
});

test('Avatar group: an agent keeps its mark, and a crowd has a short list of names', async ({
  page,
}) => {
  await page.goto('/test/states.html?state=agents-together');
  await expect(page.locator('.part-avatar')).toHaveCount(6);
  await expect(page.locator('.part-avatar .part-icon')).toHaveCount(6);
  await page.goto('/test/states.html?state=crowd');
  await page.getByRole('button', { name: /^197 more/ }).click();
  const tip = page.locator('.part-tooltip');
  await expect(tip).toContainText('Person 13, 187 more');
  expect((await boxOf(tip)).height).toBeLessThan(160);
});
