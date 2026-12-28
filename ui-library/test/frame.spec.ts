import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import react from '@vitejs/plugin-react';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { build } from 'vite';

/** `frame.html` holds the frames filling a window. It is built here and served from a folder. */
let out = '';
test.beforeAll(async () => {
  out = mkdtempSync(join(tmpdir(), 'ui-frame-'));
  await build({
    configFile: false,
    logLevel: 'error',
    base: '/__frame/',
    plugins: [react()],
    build: { outDir: out, emptyOutDir: true, rolldownOptions: { input: 'test/frame.html' } },
  });
});
test.afterAll(() => rmSync(out, { recursive: true, force: true }));

const open = async (page: Page, what = 'app') => {
  await page.route('**/__frame/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace('/__frame/', '');
    const type = { '.js': 'text/javascript', '.css': 'text/css' }[extname(path)] ?? 'text/html';
    return route.fulfill({ body: readFileSync(join(out, path)), contentType: type });
  });
  await page.goto(`/__frame/test/frame.html?case=${what}`);
  await expect(page.locator('h1')).toBeVisible();
};

const box = async (locator: Locator) => (await locator.boundingBox())!;
const isCut = (locator: Locator) =>
  locator.evaluate((element) => element.scrollWidth > element.clientWidth + 1);
/** Whether the whole of a thing shows inside the row that scrolls. */
const isSeen = (thing: Locator) =>
  thing.evaluate((element) => {
    let row = element.parentElement!;
    while (getComputedStyle(row).overflowX === 'visible') row = row.parentElement!;
    const own = element.getBoundingClientRect();
    const view = row.getBoundingClientRect();
    return own.left >= view.left - 1 && own.right <= view.right + 1;
  });
const pageScrolls = (page: Page) =>
  page.evaluate(() => document.scrollingElement!.scrollHeight - innerHeight);
const tabStops = (group: Locator) =>
  group.evaluate(
    (element) =>
      [...element.querySelectorAll<HTMLElement>('button, a[href]')].filter(
        (each) => each.tabIndex === 0,
      ).length,
  );

const look = (locator: Locator) =>
  locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.backgroundColor, style.fontWeight];
  });

const phone = { hasTouch: true, isMobile: true, viewport: { width: 390, height: 780 } };

test.describe('rows that do not fit, on a phone', () => {
  test.use(phone);

  test('the chosen tab comes into view, also when it changes later', async ({ page }) => {
    await open(page);
    const last = page.getByRole('tab', { name: 'Seasonal specials' });
    expect(await isSeen(last)).toBe(false);
    await page.getByRole('button', { name: 'Choose the last tab' }).tap();
    await expect.poll(() => isSeen(last)).toBe(true);
  });

  test('chips and filters stay on one line, with a fade where more is', async ({ page }) => {
    await open(page);
    for (const name of ['Kind', 'Filters']) {
      const group = page.getByRole('group', { name, exact: true });
      expect((await box(group)).height).toBeLessThan(64);
    }
    const chips = page.getByRole('group', { name: 'Kind' });
    await expect(chips).toHaveAttribute('data-after', '');
    await expect(chips).not.toHaveAttribute('data-before');
    expect(
      await chips.evaluate((row) => (row as HTMLElement).offsetHeight - row.clientHeight),
    ).toBe(0);
    await chips.evaluate((row) => (row.scrollLeft = row.scrollWidth));
    await expect(chips).toHaveAttribute('data-before', '');
    await expect(chips).not.toHaveAttribute('data-after');
  });

  test('the frame: long names wrap, and one thing scrolls', async ({ page }) => {
    await open(page);
    const title = page.locator('h1');
    expect(await isCut(title)).toBe(false);
    expect((await box(title)).height).toBeGreaterThan(40);
    expect(await pageScrolls(page)).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Change a field' }).tap();
    const bar = page.getByRole('group', { name: 'Changes not saved' });
    await expect(bar).toBeVisible();
    expect(await pageScrolls(page)).toBeLessThanOrEqual(0);
    const tabs = await box(page.getByRole('navigation', { name: /places/ }));
    expect(tabs.y + tabs.height).toBeLessThanOrEqual(780);
    const save = await box(bar);
    expect(save.y + save.height).toBeLessThanOrEqual(tabs.y);
  });

  test('with the keyboard of the phone open, the frame ends above it', async ({ page }) => {
    await open(page);
    await page.getByRole('textbox', { name: 'Note' }).tap();
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => 440 });
      visualViewport!.dispatchEvent(new Event('resize'));
    });
    const tabs = page.getByRole('navigation', { name: /places/ });
    await expect.poll(async () => (await box(tabs)).y + (await box(tabs)).height).toBe(440);
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => 780 });
      visualViewport!.dispatchEvent(new Event('resize'));
    });
    await expect.poll(async () => (await box(tabs)).y + (await box(tabs)).height).toBe(780);
  });

  test('every entry is 44 px under a finger', async ({ page }) => {
    await open(page);
    const small = () =>
      page.evaluate(
        () =>
          [
            ...document.querySelectorAll(
              '.part-tab-bar a, .part-tab, .part-view-tabs button, .part-filter-chips button, .part-filter-bar button, .part-side-menu a',
            ),
          ]
            .filter((each) => each.checkVisibility())
            .map((each) => each.getBoundingClientRect())
            .filter(({ width, height }) => width < 43.5 || height < 43.5).length,
      );
    expect(await small()).toBe(0);
    await page.getByRole('link', { name: /More/ }).tap();
    await expect(page.getByRole('dialog').getByRole('link', { name: /Stock/ })).toBeVisible();
    expect(await small()).toBe(0);
  });

  test('a breadcrumb of one letter is still easy to press', async ({ page }) => {
    await open(page, 'header');
    const link = await box(page.getByRole('link', { name: 'A' }));
    const hit = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x!, y!)?.textContent,
      [link.x + link.width / 2 - 20, link.y + link.height / 2],
    );
    expect(hit).toBe('A');
  });

  test('record header: the main button comes first and takes the width', async ({ page }) => {
    await open(page, 'header');
    const header = page.locator('.part-record-header');
    const title = await box(header.locator('h1'));
    const facts = await box(header.getByText('Gate Nursery'));
    const main = await box(header.getByRole('button', { name: 'Send order' }));
    const other = await box(header.getByRole('button', { name: 'Ask the grower' }));
    const more = header.getByRole('button', { name: 'More' });
    expect(main.y).toBeGreaterThan(facts.y + facts.height - 1);
    expect(main.width).toBeGreaterThan(340);
    expect(other.y).toBeGreaterThan(main.y);
    expect((await box(more)).y).toBe(other.y);
    await expect(more.getByText('More')).toBeVisible();
    expect(title.height).toBeGreaterThan(40);
    expect(await pageScrolls(page)).toBeLessThanOrEqual(0);
  });

  test('public site: the place on screen is in view, and one thing scrolls', async ({ page }) => {
    await open(page, 'public');
    const last = page.getByRole('button', { name: 'Loans' });
    await expect.poll(() => isSeen(last)).toBe(true);
    expect(await pageScrolls(page)).toBeLessThanOrEqual(0);
  });
});

test.describe('by mouse and keyboard', () => {
  test.use({ viewport: { width: 1440, height: 800 } });

  test('a row turns by the wheel', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await open(page);
    const chips = page.getByRole('group', { name: 'Kind' });
    await chips.hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(() => chips.evaluate((row) => row.scrollLeft)).toBeGreaterThan(100);
  });

  test('a row of tools is one tab stop, and arrows walk it', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await open(page);
    for (const name of ['Views', 'Kind', 'Filters']) {
      const group = page.getByRole('group', { name, exact: true });
      await expect.poll(() => tabStops(group)).toBe(1);
    }
    const chips = page.getByRole('group', { name: 'Kind' });
    await chips.getByRole('button').first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(chips.getByRole('button', { name: /Pastries/ })).toBeFocused();
    await page.keyboard.press('End');
    const last = chips.getByRole('button', { name: /Seasonal/ });
    await expect(last).toBeFocused();
    await expect.poll(() => isSeen(last)).toBe(true);
    await page.keyboard.press('Home');
    await expect(chips.getByRole('button').first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(chips.locator('button:focus')).toHaveCount(0);
  });

  test('the edge strip example is a toolbar that keeps the chosen thing in view', async ({
    page,
  }) => {
    await page.goto('/#edge-strip');
    const row = page.locator('.stage').getByRole('toolbar', { name: 'Garden beds' });
    await expect.poll(() => tabStops(row)).toBe(1);
    await row.getByRole('button', { name: 'Herbs' }).focus();
    await page.keyboard.press('ArrowLeft');
    const last = row.getByRole('button', { name: 'Seedlings' });
    await expect(last).toBeFocused();
    await expect.poll(() => isSeen(last)).toBe(true);
    await page.keyboard.press('Enter');
    await expect(last).toHaveAttribute('aria-pressed', 'true');
    await expect(row).toHaveAttribute('data-before', '');
  });

  test('a tab with an address is a link, and opens here on a plain press', async ({ page }) => {
    await open(page);
    const tab = page.getByRole('tab', { name: 'Pastries' });
    await expect(tab).toHaveAttribute('href', '/pastries');
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(page.url()).toContain('frame.html');
    const first = page.getByRole('tab', { name: 'Loaves' });
    await first.click();
    await tab.click({ modifiers: ['ControlOrMeta'] });
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await tab.click();
    await tab.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Cakes' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'Cakes' })).toHaveAttribute('aria-selected', 'true');
  });

  test('a skip link comes first, and goes to the page', async ({ page }) => {
    for (const what of ['app', 'public']) {
      await open(page, what);
      await expect(page.locator('header').first()).toBeAttached();
      await expect(page.locator('main')).toHaveCount(1);
      await page.keyboard.press('Tab');
      const skip = page.getByRole('link', { name: 'Skip to content' });
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();
      await page.keyboard.press('Enter');
      // The title of the page, or the page when it shows none.
      await expect(
        page.locator('main h1:visible, main:not(:has(h1:visible))').first(),
      ).toBeFocused();
      expect(page.url()).not.toContain('#');
    }
  });

  test('the current place looks the same, and only urgent counts are red', async ({ page }) => {
    await open(page);
    const side = page.locator('.part-side-menu [aria-current]');
    const [fill, weight] = await look(side);
    expect(weight).toBe('600');
    await page.setViewportSize({ width: 390, height: 780 });
    const bar = page.locator('.part-tab-bar [aria-current]');
    expect((await look(bar.locator('.part-mark')))[0]).toBe(fill);
    expect((await look(bar))[1]).toBe(weight);
    const red = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = 'var(--part-bad-ink)';
      return getComputedStyle(probe).color;
    });
    const badge = (name: RegExp) =>
      look(page.locator('.part-tab-bar a', { hasText: name }).locator('b'));
    expect((await badge(/Orders/))[0]).not.toBe(red);
    expect((await badge(/Bakes/))[0]).toBe(red);
    await expect(page.getByRole('link', { name: /Bakes/ })).toHaveAccessibleName(/urgent/);
    // What needs the person now shows from behind More too.
    await expect(page.getByRole('link', { name: /More/ })).toHaveAccessibleName(/2 .*urgent/);
  });

  test('the line of a tab moves on the press, before the content comes', async ({ page }) => {
    await open(page, 'app&slow');
    const tab = page.getByRole('tab', { name: 'Cakes' });
    const line = page.locator('.part-line');
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: 300 });
    await expect
      .poll(async () => Math.abs((await box(line)).x - (await box(tab)).x), { timeout: 500 })
      .toBeLessThan(1);
    // The app has not answered yet.
    await expect(page.getByRole('tabpanel')).toHaveText('Cakes on the shelf');
  });

  test('the line glides for a mouse in under 200 ms', async ({ page }) => {
    await open(page);
    const line = page.locator('.part-line');
    await page.getByRole('tab', { name: 'Cakes' }).click();
    const seconds = await line.evaluate((element) =>
      parseFloat(getComputedStyle(element).transitionDuration),
    );
    expect(seconds).toBeGreaterThan(0);
    expect(seconds).toBeLessThan(0.2);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(line).toHaveCSS('transition-duration', '0s');
  });

  test('a new place gives its title the focus, with a box only for the keyboard', async ({
    page,
  }) => {
    await open(page);
    const title = page.locator('h1');
    await page.getByRole('link', { name: /People/ }).click();
    await expect(title).toHaveText('people');
    await expect(title).toBeFocused();
    await expect(title).toHaveCSS('outline-style', 'none');
    await page.getByRole('link', { name: /Stock/ }).focus();
    await page.keyboard.press('Enter');
    await expect(title).toHaveText('stock');
    await expect(title).toBeFocused();
    await expect(title).toHaveCSS('outline-style', 'solid');
  });

  test('on a public site too', async ({ page }) => {
    await open(page, 'public');
    await page.getByRole('button', { name: 'Events' }).click();
    await expect(page.locator('h1')).toBeFocused();
    await expect(page.locator('h1')).toHaveCSS('outline-style', 'none');
  });

  test('record header: the main button stands far right, and More is three dots', async ({
    page,
  }) => {
    await open(page, 'header');
    const header = page.locator('.part-record-header');
    const title = await box(header.locator('h1'));
    const main = await box(header.getByRole('button', { name: 'Send order' }));
    const more = header.getByRole('button', { name: 'More' });
    expect(main.y).toBeLessThan(title.y + title.height);
    expect(main.x + main.width).toBeGreaterThan(1400);
    expect((await box(more)).x).toBeLessThan(main.x);
    expect((await box(more)).width).toBeLessThan(48);
  });
});

test.describe('from a phone to the drawer', () => {
  test.use(phone);

  test('a place chosen under More gives its title the focus', async ({ page }) => {
    await open(page);
    await page.getByRole('link', { name: /More/ }).tap();
    await page
      .getByRole('dialog')
      .getByRole('link', { name: /People/ })
      .tap();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('h1')).toBeFocused();
  });
});
