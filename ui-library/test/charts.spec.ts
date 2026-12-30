import { fileURLToPath } from 'node:url';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';

const open = async (page: Page, id: string, nth = 0) => {
  await page.goto(`/#${id}`);
  const stage = page.locator('.stage').nth(nth);
  await stage.scrollIntoViewIfNeeded();
  return stage;
};
const box = async (locator: Locator) => (await locator.boundingBox())!;
const phone = { hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } };
const still = { contextOptions: { reducedMotion: 'reduce' as const } };

/** The states that no example shows are served from `test/charts.html`. */
let server: ViteDevServer;
let base = '';
const state = async (page: Page, name: string) => {
  await page.goto(`${base}test/charts.html?state=${name}`);
  await expect(page.locator('.part-chart, .part-box, .part-sparkline').first()).toBeVisible();
};
const texts = (locator: Locator) => locator.allTextContents();
const axisOf = (page: Page) => texts(page.locator('svg.part-hit g > line.part-grid + text'));

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('..', import.meta.url)),
    server: { port: 0, host: '127.0.0.1' },
    logLevel: 'silent',
  });
  await server.listen();
  base = server.resolvedUrls!.local[0]!;
  // The first load compiles everything, which takes longer than a test may.
  await server.warmupRequest('/test/charts.tsx');
});
test.afterAll(() => server.close());

test.describe('Axis and figures', () => {
  test('one form of money on an axis, and it ends just above the highest', async ({ page }) => {
    await state(page, 'money');
    expect(await axisOf(page)).toEqual(['$0', '$2K', '$4K', '$6K', '$8K', '$10K', '$12K']);
  });
  test('things that come whole get whole steps', async ({ page }) => {
    await state(page, 'whole');
    expect(await axisOf(page)).toEqual(['0', '1', '2', '3']);
  });
  test('a column of large amounts has one form', async ({ page }) => {
    await state(page, 'stages');
    await expect(page.locator('.part-row > strong')).toHaveText(['$58.0K', '$184.2K']);
  });
});

test.describe('Nothing, one value and zeros', () => {
  test('no data says so and keeps the height', async ({ page }) => {
    await state(page, 'none');
    const none = page.locator('.part-none');
    await expect(none).toHaveText('No data yet');
    expect((await box(none)).height).toBe(220);
    await expect(page.getByRole('button', { name: 'Table' })).toHaveCount(0);
  });
  test('zeros say so, without a number on every bar', async ({ page }) => {
    await state(page, 'zeros');
    await expect(page.getByText('All values are zero.')).toBeVisible();
    await expect(page.locator('.part-value-label')).toHaveCount(0);
    expect(await axisOf(page)).toEqual(['0', '1']);
  });
  test('one value stands in the middle and says so', async ({ page }) => {
    await state(page, 'one');
    await expect(page.getByText('Only one value so far.')).toBeVisible();
    const [dot, plot] = [
      await box(page.locator('.part-dot')),
      await box(page.locator('.part-hit')),
    ];
    expect(Math.abs(dot.x - (plot.x + plot.width / 2))).toBeLessThan(40);
  });
  test('a sparkline without values shows the sign for nothing', async ({ page }) => {
    await state(page, 'spark');
    await expect(page.getByRole('img', { name: 'Nothing. No data.' })).toHaveText('—');
  });
});

test.describe('Reading a point', () => {
  test.use(still);
  test('the keyboard shows the value, the date and the change', async ({ page }) => {
    const stage = await open(page, 'line-chart');
    const plot = stage.getByRole('img');
    await stage.getByRole('button', { name: 'Table' }).focus();
    await page.keyboard.press('Tab');
    await expect(plot).toBeFocused();
    const tip = stage.locator('.part-chart-tip');
    await expect(tip).toContainText('Dec 21');
    await expect(tip).toContainText('91');
    await expect(tip).toContainText('+5');
    await expect(tip).toContainText('Change from Dec 14');
    await page.keyboard.press('ArrowLeft');
    await expect(stage.locator('[aria-live]')).toContainText('Dec 14: On time 86, up 6 from Dec 7');
    await page.keyboard.press('Escape');
    await expect(tip).toHaveCount(0);
  });
  test('the tip never leaves the chart, on either side', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const stage = await open(page, 'line-chart', 2);
    const plot = await box(stage.locator('.part-plot'));
    for (let step = 0; step <= 10; step++) {
      await page.mouse.move(plot.x + 2 + ((plot.width - 4) * step) / 10, plot.y + 100);
      const tip = await box(stage.locator('.part-chart-tip'));
      expect(tip.x).toBeGreaterThanOrEqual(plot.x - 0.5);
      expect(tip.x + tip.width).toBeLessThanOrEqual(plot.x + plot.width + 0.5);
    }
  });
  test.describe('by finger', () => {
    test.use(phone);
    test('a press and slide reads, and the reading stays until a press elsewhere', async ({
      page,
    }) => {
      const stage = await open(page, 'line-chart');
      const plot = await box(stage.locator('.part-plot'));
      const cdp = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: x === undefined ? [] : [{ x, y: plot.y + 100 }],
        });
      const tip = stage.locator('.part-chart-tip');
      await touch('touchStart', plot.x + 40);
      await expect(tip).toContainText('Nov 2');
      for (let step = 1; step <= 8; step++) {
        await touch('touchMove', plot.x + 40 + ((plot.width - 46) * step) / 8);
      }
      await expect(tip).toContainText('Dec 21');
      await touch('touchEnd');
      await expect(tip).toContainText('Dec 21');
      await page.locator('h1').first().tap();
      await expect(tip).toHaveCount(0);
    });
  });
});

test.describe('What is behind', () => {
  test.use(still);
  test('a bar opens by mouse and by keyboard, and has a name', async ({ page }) => {
    const stage = await open(page, 'bar-chart', 3);
    await stage.getByRole('button', { name: 'Marigold: Crates 58' }).click();
    await expect(stage.getByRole('status')).toHaveText('Opened Marigold');
    await page.keyboard.press('ArrowRight');
    await expect(stage.getByRole('button', { name: /^Northern Star/ })).toBeFocused();
    await expect(stage.locator('.part-chart-tip')).toContainText('Northern Star');
    await page.keyboard.press('Enter');
    await expect(stage.getByRole('status')).toHaveText('Opened Northern Star');
  });
  test('with a link for each bar, only one is in the tab order', async ({ page }) => {
    await state(page, 'links');
    await expect(page.getByRole('link')).toHaveCount(5);
    await expect(page.locator('a[tabindex="0"]')).toHaveCount(1);
    await page.getByRole('link', { name: 'Tue: Crates 9' }).click();
    await expect(page).toHaveURL(/#day-Tue$/);
  });
  test('a figure is a link over its whole card', async ({ page }) => {
    await state(page, 'stats');
    const card = page.locator('.part-stat').nth(2);
    await expect(card.getByRole('link', { name: 'Takings: $84.2K' })).toBeVisible();
    const { x, y, width, height } = await box(card);
    await page.mouse.click(x + width - 8, y + height - 8);
    await expect(page).toHaveURL(/#takings$/);
    const stage = await open(page, 'stat', 2);
    await stage.getByRole('button', { name: 'Books out: 212' }).press('Enter');
    await expect(stage.getByRole('status')).toHaveText('Opened the loans');
  });
});

test.describe('A new period', () => {
  test('the chooser is inside its chart, and the height stays', async ({ page }) => {
    const stage = await open(page, 'line-chart', 1);
    const chart = stage.getByRole('figure', { name: 'Orders' });
    const before = await box(chart);
    await chart.getByRole('radiogroup', { name: 'Period of Orders' }).getByText('7 days').click();
    await page.waitForTimeout(400);
    expect((await box(chart)).height).toBe(before.height);
  });
  test('old data stays while the new loads, then moves over', async ({ page }) => {
    await state(page, 'loads');
    const line = page.locator('polyline');
    const chart = page.getByRole('figure');
    const height = (await box(chart)).height;
    const old = await line.getAttribute('points');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(chart).toHaveAttribute('aria-busy', 'true');
    expect(await line.getAttribute('points')).toBe(old);
    expect((await box(chart)).height).toBe(height);
    // The new days share no label with the old ones, so the shape moves and does not jump.
    const seen = page.evaluate(
      () =>
        new Promise<string[]>((done) => {
          const points: string[] = [];
          const from = performance.now();
          const look = () => {
            points.push(document.querySelector('polyline')!.getAttribute('points')!);
            if (performance.now() - from < 600) requestAnimationFrame(look);
            else done(points);
          };
          requestAnimationFrame(look);
        }),
    );
    await page.getByRole('button', { name: 'Next' }).click();
    const frames = new Set(await seen);
    expect(frames.size).toBeGreaterThan(5);
    await expect(chart).not.toHaveAttribute('aria-busy');
  });
});

test.describe('On a phone', () => {
  test.use(phone);
  test('labels do not overlap, and the first and last show', async ({ page }) => {
    await state(page, 'long');
    for (const [nth, first, last] of [
      [0, 'Sep 1', 'Sep 90'],
      [1, /^Walled/, /nursery$/],
    ] as const) {
      // The labels under the plot stand on its last line.
      const labels = page.locator('svg.part-hit').nth(nth).locator('text[y="216"]');
      await expect(labels.first()).toHaveText(first);
      await expect(labels.last()).toHaveText(last);
      const boxes = await Promise.all((await labels.all()).map(box));
      for (const [at, each] of boxes.entries()) {
        const next = boxes[at + 1];
        if (next) expect(each.x + each.width).toBeLessThan(next.x);
        expect(each.x).toBeGreaterThanOrEqual(0);
        expect(each.x + each.width).toBeLessThanOrEqual(390);
      }
    }
  });
  test('four figures stand two by two, with shared baselines', async ({ page }) => {
    await state(page, 'stats');
    const tops = async (part: string) =>
      Promise.all((await page.locator(part).all()).map(async (each) => (await box(each)).y));
    const cards = await tops('.part-stat');
    expect(cards[0]).toBe(cards[1]);
    expect(cards[2]).toBe(cards[3]);
    expect(cards[2]).toBeGreaterThan(cards[0]!);
    const values = await tops('.part-stat > strong');
    expect(values[0]).toBe(values[1]);
    expect(values[2]).toBe(values[3]);
  });
  test('four figures stand in one line when there is room', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await state(page, 'stats');
    const cards = await page.locator('.part-stat').all();
    const tops = await Promise.all(cards.map(async (each) => (await box(each)).y));
    expect(new Set(tops).size).toBe(1);
  });
});

test.describe('Lists of facts', () => {
  test('one label width, a missing value in words, links and copies', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const stage = await open(page, 'description-list', 1);
    await expect(stage.getByRole('link', { name: /harbormaster@/ })).toHaveAttribute(
      'href',
      /^mailto:/,
    );
    await expect(stage.getByText('No value')).toBeAttached();
    await stage.getByRole('button', { name: 'Copy' }).first().press('Enter');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'harbormaster@northquay.example',
    );
    const width = (await box(stage.locator('dt').first())).width;
    const facts = await open(page, 'fact-list');
    expect((await box(facts.locator('dt').first())).width).toBe(width);
    await expect(facts.getByRole('link', { name: 'orders@fern.example' })).toBeVisible();
    await expect(facts.getByText('No value')).toBeAttached();
  });
});

test.describe('Marks', () => {
  /** The contrast of each mark color against the card it is on. */
  for (const theme of ['light', 'dark']) {
    test(`every series color reaches 3:1 in ${theme}`, async ({ page }) => {
      await page.goto(`${base}test/charts.html?state=whole&theme=${theme}`);
      await expect(page.locator('.part-chart')).toBeVisible();
      const ratios = await page.evaluate(async () => {
        const { colorOf } = await import('/src/base/chart.ts' as string);
        const canvas = document.createElement('canvas').getContext('2d')!;
        const light = (color: string) => {
          const probe = document.createElement('i');
          probe.style.color = color;
          document.querySelector('.part-chart')!.append(probe);
          canvas.fillStyle = getComputedStyle(probe).color;
          probe.remove();
          canvas.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((part) => {
            const share = part / 255;
            return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05;
        };
        const card = light('var(--part-face)');
        return [1, 2, 3, 4, 5, 6, 'muted', 'accent'].map((color) => {
          const mark = light(colorOf({ color }, 0));
          return Math.max(mark, card) / Math.min(mark, card);
        });
      });
      for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(3);
    });
  }
});
