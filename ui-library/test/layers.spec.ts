import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { build, preview, type PreviewServer } from 'vite';

/* The scenes of `layers.html` are built once for each worker and served on a free port. */
const root = fileURLToPath(new URL('..', import.meta.url));
let server: PreviewServer;
let scenes: string;
test.beforeAll(async () => {
  const settings = {
    root,
    configFile: false as const,
    logLevel: 'silent' as const,
    plugins: [react()],
    build: {
      outDir: `node_modules/.layers/${test.info().parallelIndex}`,
      emptyOutDir: true,
      rolldownOptions: { input: `${root}test/layers.html` },
    },
  };
  await build(settings);
  server = await preview({ ...settings, preview: { port: 0, host: '127.0.0.1' } });
  const address = server.httpServer.address() as { port: number };
  scenes = `http://127.0.0.1:${address.port}/test/layers.html?scene=`;
});
test.afterAll(() => server?.close());

const scene = async (page: Page, name: string) => {
  await page.goto(scenes + name);
};
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const finish = (page: Page, ok = true) => page.evaluate((good) => window.finish(good), ok);
const box = async (locator: Locator) => (await locator.boundingBox())!;
const overlaps = async (a: Locator, b: Locator) => {
  const [one, two] = [await box(a), await box(b)];
  return (
    one.x < two.x + two.width &&
    two.x < one.x + one.width &&
    one.y < two.y + two.height &&
    two.y < one.y + one.height
  );
};
const messages = (page: Page) => page.locator('.part-toast:not([data-ending-style])');

const named = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const column = (page: Page, name: string) =>
  page.getByRole('region', { name }).locator('li[data-id] .part-head > :first-child');
const card = (page: Page, name: string) => page.locator('li[data-id]', { hasText: name });
/** Notes every order that the column Grow ever shows. */
const watch = (page: Page) =>
  page.evaluate(() => {
    const grow = document.querySelector('section[data-column="grow"]')!;
    const note = () => {
      const names = [...grow.querySelectorAll('li[data-id] strong')].map(
        (each) => each.textContent,
      );
      (window as unknown as { seen: Set<string> }).seen.add(names.join());
    };
    (window as unknown as { seen: Set<string> }).seen = new Set();
    new MutationObserver(note).observe(grow, { childList: true, subtree: true });
  });

const drag = async (page: Page, name: string, onto: string) => {
  const from = await box(card(page, name));
  const to = await box(card(page, onto));
  await page.mouse.move(from.x + 20, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(to.x + 30, to.y + to.height * 0.75, { steps: 8 });
};

test.describe('Toaster', () => {
  test('newer news about a thing takes its place, and a repeat counts', async ({ page }) => {
    await scene(page, 'ToastScene');
    await press(page, 'Packed');
    await press(page, 'Sent');
    await expect(messages(page)).toHaveCount(1);
    await expect(messages(page)).toContainText('Loaf order 18 sent');
    await press(page, 'Copy');
    await press(page, 'Copy');
    await expect(messages(page)).toHaveCount(2);
    await expect(messages(page).filter({ hasText: 'Berth list' })).toContainText('2 times');
  });

  test('three at most are in view', async ({ page }) => {
    await scene(page, 'ToastScene');
    for (const at of [1, 2, 3, 4]) await press(page, `Crate ${at}`);
    await expect(page.locator('.part-toast:not([data-limited])')).toHaveCount(3);
  });

  test('Saving turns into Saved in the same message', async ({ page }) => {
    await scene(page, 'ToastScene');
    await press(page, 'Save shelf');
    await expect(messages(page)).toContainText('Saving shelf 4');
    await messages(page).evaluate((each) => each.setAttribute('data-first', ''));
    await finish(page);
    await expect(messages(page)).toContainText('Shelf 4 saved');
    await expect(messages(page)).toHaveAttribute('data-first', '');
  });

  test('messages leave with their place, and a way back stays 10 seconds', async ({ page }) => {
    await page.clock.install();
    await scene(page, 'ToastScene');
    await press(page, 'Copy');
    await press(page, 'Remove');
    await page.clock.runFor(1000);
    await press(page, 'Go elsewhere');
    await page.clock.runFor(1000);
    await expect(messages(page).filter({ hasText: 'Berth list' })).toHaveCount(0);
    await expect(messages(page)).toContainText('Rose bed 2 removed');
    await page.clock.runFor(9000);
    await expect(messages(page)).toHaveCount(0);
  });

  for (const [width, height] of [
    [1440, 900],
    [390, 780],
  ] as const) {
    test(`at ${width} it covers no main button and no title`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await scene(page, 'ToastScene');
      const height0 = await page.evaluate(() => document.documentElement.scrollHeight);
      await press(page, 'Remove');
      const main = page.getByRole('button', { name: 'Bake all' });
      await expect.poll(() => overlaps(messages(page), main)).toBe(false);
      expect(await overlaps(messages(page), page.getByRole('heading'))).toBe(false);
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height0);
    });
  }

  test('it stays above the keyboard of a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await scene(page, 'ToastScene');
    await page.evaluate(() => {
      Object.defineProperty(window.visualViewport, 'height', { get: () => 480 });
      window.visualViewport!.dispatchEvent(new Event('resize'));
    });
    await press(page, 'Copy');
    await expect
      .poll(async () => {
        const at = await box(messages(page));
        return at.y + at.height;
      })
      .toBeLessThanOrEqual(480);
  });
});

test.describe('Dialog and drawer', () => {
  for (const what of ['dialog', 'drawer']) {
    test(`a ${what} that mounts open moves in`, async ({ page }) => {
      await scene(page, 'Mounted');
      await page.evaluate(() => {
        document.addEventListener('transitionrun', ({ target }) => {
          const name = (target as Element).className;
          if (/part-(dialog|drawer)/.test(name)) document.body.dataset.moved = 'yes';
        });
      });
      await press(page, `Mount ${what}`);
      await expect(page.locator('body')).toHaveAttribute('data-moved', 'yes');
    });
  }

  test('a long list scrolls and fades, and the buttons stay in view', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await scene(page, 'Long');
    await press(page, 'Long list');
    const body = page.locator('.part-dialog .part-body');
    expect(await body.evaluate((each) => each.scrollHeight > each.clientHeight)).toBe(true);
    expect(await body.evaluate((each) => getComputedStyle(each).maskImage)).toContain('gradient');
    const bake = page.getByRole('button', { name: 'Bake loaves' });
    await expect(bake).toBeInViewport({ ratio: 1 });
    await body.evaluate((each) => each.scrollTo(0, each.scrollHeight));
    await expect(bake).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('heading', { name: 'Loaves for Friday' })).toBeInViewport();
  });

  test('a field in a sheet stays above the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await scene(page, 'Long');
    await press(page, 'Sheet');
    const note = page.getByLabel('Note');
    await note.focus();
    await page.evaluate(() => {
      Object.defineProperty(window.visualViewport, 'height', { get: () => 440 });
      window.visualViewport!.dispatchEvent(new Event('resize'));
    });
    await expect
      .poll(async () => {
        const at = await box(note);
        return at.y + at.height;
      })
      .toBeLessThanOrEqual(440);
    const add = page.getByRole('button', { name: 'Add berth' });
    await expect
      .poll(async () => {
        const at = await box(add);
        return at.y + at.height;
      })
      .toBeLessThanOrEqual(440);
  });
});

test.describe('A confirming button', () => {
  test('waits for the number without a change of height', async ({ page }) => {
    await scene(page, 'Counting');
    await press(page, 'Tell members');
    const dialog = page.getByRole('alertdialog');
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await expect(dialog.locator('.part-wait')).toHaveText('Counting the members');
    await expect(dialog.getByRole('definition').last()).toHaveText('—');
    const send = dialog.getByRole('button', { name: /Send notice/ });
    await expect(send).toHaveAttribute('aria-disabled', 'true');
    await send.click({ force: true });
    await expect(page.locator('output')).toHaveText('');
    const before = await dialog.evaluate((each) => (each as HTMLElement).offsetHeight);
    await finish(page);
    await expect(dialog.getByRole('definition').last()).toHaveText('84');
    expect(await dialog.evaluate((each) => (each as HTMLElement).offsetHeight)).toBe(before);
    await send.click();
    await expect(page.locator('output')).toHaveText('sent');
  });
});

test.describe('Focus comes back', () => {
  test('to what opened the layer', async ({ page }) => {
    await scene(page, 'Returning');
    await press(page, 'Remove Spelt');
    await page.keyboard.press('Escape');
    await expect(named(page, 'Remove Spelt')).toBeFocused();
  });

  test('to the neighbor when the row is gone', async ({ page }) => {
    await scene(page, 'Returning');
    await press(page, 'Remove Spelt');
    await press(page, 'Remove flour');
    await expect(named(page, 'Remove Wheat')).toBeFocused();
  });

  test('to the neighbor when a menu takes its own row away', async ({ page }) => {
    await scene(page, 'Returning');
    await press(page, 'Spelt menu');
    await page.getByRole('menuitem', { name: 'Drop' }).click();
    await expect(named(page, 'Wheat menu')).toBeFocused();
  });

  test('a key right after the palette opens is not lost', async ({ page }) => {
    await scene(page, 'Returning');
    await named(page, 'Order flour').focus();
    await page.evaluate(async () => {
      for (const [key, ctrlKey] of [
        ['k', true],
        ['Enter', false],
      ] as const) {
        const event = new KeyboardEvent('keydown', {
          key,
          ctrlKey,
          bubbles: true,
          cancelable: true,
        });
        document.activeElement!.dispatchEvent(event);
        await new Promise((done) => setTimeout(done));
      }
    });
    await expect(page.getByRole('dialog', { name: 'About flour' })).toBeVisible();
  });

  test('to the named place, not the main button, after the palette', async ({ page }) => {
    await scene(page, 'Returning');
    await named(page, 'Order flour').focus();
    await page.keyboard.press('ControlOrMeta+k');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'About flour' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Flour', exact: true })).toBeFocused();
  });
});

test.describe('Small parts', () => {
  test('a tooltip shows only for text that is cut', async ({ page }) => {
    await scene(page, 'Small');
    await page.getByRole('button', { name: 'Rye' }).hover();
    await page.waitForTimeout(700);
    await expect(page.locator('.part-tooltip')).toHaveCount(0);
    await page.getByRole('button', { name: /Sourdough/ }).hover();
    await expect(page.locator('.part-tooltip')).toHaveText('Sourdough with walnuts and figs');
  });

  test('a menu entry that is off says why, and does nothing', async ({ page }) => {
    await scene(page, 'Returning');
    await press(page, 'Rye menu');
    const entry = page.getByRole('menuitem', { name: /Reorder/ });
    await expect(entry).toContainText('The mill is closed until Monday');
    await expect(entry).toHaveAttribute('aria-disabled', 'true');
    await entry.click({ force: true });
    await expect(page.getByRole('menu')).toBeVisible();
  });

  test('a split button keeps the focus while its choice is sent', async ({ page }) => {
    await scene(page, 'Small');
    await press(page, 'More ways to send order');
    await page.getByRole('menuitem', { name: 'Send later' }).click();
    const more = page.getByRole('button', { name: 'More ways to send order' });
    await expect(more).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toHaveCount(0);
  });

  test('a press beside a question that stays open leaves the focus in it', async ({ page }) => {
    await page.goto('/#confirm-dialog');
    await page.locator('.stage').first().getByRole('button').first().click();
    const cancel = page.getByRole('button', { name: 'Cancel' });
    await expect(cancel).toBeFocused();
    await page.mouse.click(5, 5);
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await expect(cancel).toBeFocused();
  });

  test('in Safari, where a press gives no focus, the palette goes back to its button', async ({
    page,
  }) => {
    await page.goto('/#command-palette');
    const button = page.getByRole('button', { name: /Search or press/ });
    await button.evaluate((each) =>
      each.addEventListener('mousedown', (event) => event.preventDefault()),
    );
    await button.click();
    await expect(page.getByRole('combobox')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  });

  test('a press shows within 100 ms', async ({ page }) => {
    await scene(page, 'Mounted');
    const button = page.getByRole('button', { name: 'Mount dialog' });
    await button.hover();
    await page.mouse.down();
    await page.waitForTimeout(100);
    const scale = await button.evaluate(
      (each) => new DOMMatrix(getComputedStyle(each).transform).a,
    );
    expect(scale).toBeLessThan(0.975);
  });
});

test.describe('Board', () => {
  test('a dropped card stays where it was dropped until the app has it', async ({ page }) => {
    await scene(page, 'Beds');
    await drag(page, 'Carrots', 'Beans');
    await expect(page.locator('li[data-gap]')).toHaveCount(1);
    await page.mouse.up();
    await watch(page);
    await finish(page);
    await page.waitForTimeout(500);
    await expect(column(page, 'Grow')).toHaveText(['Beans', 'Carrots', 'Squash']);
    const seen = await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen]);
    expect(seen.filter((order) => !order.includes('Carrots'))).toEqual([]);
  });

  test('a refused card goes back with the reason', async ({ page }) => {
    await scene(page, 'Beds');
    await drag(page, 'Carrots', 'Beans');
    await page.mouse.up();
    await finish(page, false);
    await expect(column(page, 'Sow')).toHaveText(['Carrots', 'Leeks']);
    await expect(card(page, 'Carrots').getByRole('alert')).toHaveText('The dock is full.');
  });

  test('Escape ends a drag', async ({ page }) => {
    await scene(page, 'Beds');
    await drag(page, 'Carrots', 'Beans');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(column(page, 'Sow')).toHaveText(['Carrots', 'Leeks']);
    await expect(page.locator('[data-ghost], [data-gap]')).toHaveCount(0);
  });

  test('letting go after Escape is not a click', async ({ page }) => {
    await scene(page, 'Beds');
    await page.evaluate(() => {
      window.addEventListener('click', () => (document.title = 'clicked'));
    });
    const at = (await card(page, 'Carrots').boundingBox())!;
    await page.mouse.move(at.x + 20, at.y + 12);
    await page.mouse.down();
    await page.mouse.move(at.x + 32, at.y + 14, { steps: 4 });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(50);
    await page.mouse.up();
    await expect(page).not.toHaveTitle('clicked');
  });

  test('the keyboard moves a card and says where it is', async ({ page }) => {
    await scene(page, 'Beds');
    await card(page, 'Carrots').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.part-board > [role="status"]')).toHaveText(
      'Carrots: Grow, place 1 of 3.',
    );
    await page.keyboard.press('Space');
    await finish(page);
    await expect(column(page, 'Grow')).toHaveText(['Carrots', 'Beans', 'Squash']);
    await expect(card(page, 'Carrots')).toBeFocused();
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    test('a button with a word moves a card', async ({ page }) => {
      await scene(page, 'Beds');
      const move = page.getByRole('button', { name: 'Move Carrots' });
      await expect(move).toHaveText('Move');
      expect((await box(move)).height).toBeGreaterThanOrEqual(44);
      await move.tap();
      await page.getByRole('menuitem', { name: 'Grow' }).tap();
      await finish(page);
      await page.getByRole('button', { name: /^Grow/ }).tap();
      await expect(column(page, 'Grow')).toHaveText(['Beans', 'Squash', 'Carrots']);
    });
  });
});

test.describe('Command palette', () => {
  test('the old results stay while the server searches', async ({ page }) => {
    await scene(page, 'Search');
    await press(page, 'Find a plant');
    await page.getByRole('combobox').fill('ros');
    await expect(page.getByRole('status', { name: 'Searching' })).toBeVisible();
    await expect(page.getByRole('option')).toHaveCount(3);
    await finish(page);
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(page.locator('output')).toHaveText('Rosemary');
  });

  test('the best match is chosen at once', async ({ page }) => {
    await page.goto('/#command-palette');
    await page.locator('.stage').first().getByRole('button').click();
    await page.getByRole('combobox').fill('s');
    await expect(page.getByRole('option').first()).toContainText(/Suppliers|Settings/);
    await expect(page.getByRole('option').first()).toHaveAttribute('data-highlighted', '');
  });
});
