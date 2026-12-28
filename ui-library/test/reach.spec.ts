import { writeFileSync } from 'node:fs';
import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test';

/** What a hand does that a plain click does not: a swipe, a long drag, and files from outside. */
const open = async (page: Page, id: string, nth = 0) => {
  await page.goto(`/#${id}`);
  const stage = page.locator('.stage').nth(nth);
  await stage.scrollIntoViewIfNeeded();
  return stage;
};
type Point = { x: number; y: number };
const middle = async (locator: Locator): Promise<Point> => {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
/** Real touches, so the browser decides what scrolls and what it cancels. */
const touch = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', at?: Point) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
const slide = async (cdp: CDPSession, from: Point, to: Point) => {
  for (let step = 1; step <= 8; step++) {
    await touch(cdp, 'touchMove', {
      x: from.x + ((to.x - from.x) * step) / 8,
      y: from.y + ((to.y - from.y) * step) / 8,
    });
  }
};

const setUp = async (page: Page) => {
  const stage = await open(page, 'day-calendar');
  const grid = stage.locator('.part-grid-scroll');
  await expect(grid).toBeVisible();
  const cdp = await page.context().newCDPSession(page);
  const column = stage.locator('.part-col[data-shown]');
  /** A quick swipe across the grid, `dx` to the side and `dy` down, from empty time or a block. */
  const swipe = async (dx: number, dy = 0, on?: Locator) => {
    const box = (await grid.boundingBox())!;
    const from = on
      ? await middle(on)
      : { x: box.x + box.width / 2 - dx / 2, y: box.y + box.height - 24 };
    await touch(cdp, 'touchStart', from);
    await slide(cdp, from, { x: from.x + dx, y: from.y + dy });
    await touch(cdp, 'touchEnd');
  };
  return { stage, grid, column, swipe };
};
const person = (column: Locator, name: string) =>
  expect(column).toHaveAttribute('aria-label', new RegExp(`^${name}`));

test.describe('Day calendar on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  test('the arrow and the cross of a list to search are easy to press', async ({ page }) => {
    await page.goto('/#combobox');
    const field = page.locator('.stage .part-combobox').first();
    await field.getByRole('combobox').fill('hal');
    await page.getByRole('option').first().tap();
    const whole = (await field.boundingBox())!;
    await expect(field.getByRole('button')).toHaveCount(2);
    for (const button of await field.getByRole('button').all()) {
      const box = (await button.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x + box.width).toBeLessThanOrEqual(whole.x + whole.width);
      expect(box.y + box.height).toBeLessThanOrEqual(whole.y + whole.height + 1);
    }
  });

  test('a swipe turns from person to person, and stops at the ends', async ({ page }) => {
    const { stage, column, swipe } = await setUp(page);
    await person(column, 'Ana');
    await swipe(-160);
    await person(column, 'Ivo');
    await swipe(-160);
    await person(column, 'Sam');
    await swipe(-160);
    await person(column, 'Sam');
    await swipe(160);
    await person(column, 'Ivo');
    await expect(stage.getByRole('button', { name: /New visit/ })).toHaveCount(0);
  });

  test('a swipe that starts on a booking turns too, and does not open it', async ({ page }) => {
    const { stage, column, swipe } = await setUp(page);
    await page.evaluate(() =>
      addEventListener('click', () => (document.body.dataset.clicked = ''), true),
    );
    await swipe(-160, 0, stage.locator('[data-event="2"]'));
    await person(column, 'Ivo');
    await expect(page.locator('body')).not.toHaveAttribute('data-clicked');
  });

  test('in the week view a swipe turns the day', async ({ page }) => {
    const { stage, column, swipe } = await setUp(page);
    await stage.getByRole('radio', { name: 'Week' }).tap();
    await expect(column).toHaveAttribute('aria-label', /Thursday/);
    await swipe(-160);
    await expect(column).toHaveAttribute('aria-label', /Friday/);
    await swipe(160);
    await expect(column).toHaveAttribute('aria-label', /Thursday/);
  });

  test('a swipe up or down scrolls the hours and turns nothing', async ({ page }) => {
    const { grid, column, swipe } = await setUp(page);
    const top = () => grid.evaluate((box) => box.scrollTop);
    const before = await top();
    await swipe(-40, -240);
    await expect.poll(top).toBeGreaterThan(before);
    await person(column, 'Ana');
  });
});

const columns = async (page: Page) => {
  const stage = await open(page, 'board');
  const strip = stage.locator('.part-board-columns');
  await expect(strip).toBeVisible();
  const scroll = () =>
    strip.evaluate((box) => ({ at: box.scrollLeft, end: box.scrollWidth - box.clientWidth }));
  expect((await scroll()).end).toBeGreaterThan(100);
  const column = (name: string) => stage.getByRole('region', { name });
  const card = stage.locator('li[data-id="1"]:not([data-ghost])');
  /** A point near one side of the columns. `inside` is below zero for a point past the edge. */
  const side = async (to: 'left' | 'right', inside: number) => {
    const box = (await strip.boundingBox())!;
    return {
      x: to === 'left' ? box.x + inside : box.x + box.width - inside,
      y: box.y + 140,
    };
  };
  const atEnd = () => expect.poll(async () => (await scroll()).end - (await scroll()).at).toBe(0);
  const atStart = () => expect.poll(async () => (await scroll()).at).toBe(0);
  return { stage, column, card, side, atEnd, atStart };
};

test.describe('Board wider than the screen', () => {
  test.use({ viewport: { width: 760, height: 800 } });

  for (const [where, inside] of [
    ['near the edge', 12],
    ['just past the edge', -16],
  ] as const) {
    test(`a card held ${where} scrolls to the far column, and drops there`, async ({ page }) => {
      const { column, card, side, atEnd, atStart } = await columns(page);
      const from = await middle(card);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      const right = await side('right', inside);
      await page.mouse.move(right.x, right.y, { steps: 8 });
      await atEnd();
      await page.mouse.up();
      await expect(column('Booked').locator('li[data-id="1"]')).toBeVisible();
      await expect(page.locator('[data-ghost]')).toHaveCount(0);

      const back = await middle(card);
      await page.mouse.move(back.x, back.y);
      await page.mouse.down();
      const left = await side('left', inside);
      await page.mouse.move(left.x, left.y, { steps: 8 });
      await atStart();
      await page.mouse.up();
      await expect(column('Lead').locator('li[data-id="1"]')).toBeVisible();
    });
  }
});

test.describe('Board under a finger', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 760, height: 800 } });

  test('a held card scrolls the board at its edge, and drops in the far column', async ({
    page,
  }) => {
    const { column, card, side, atEnd } = await columns(page);
    const cdp = await page.context().newCDPSession(page);
    const from = await middle(card);
    await touch(cdp, 'touchStart', from);
    await expect(page.locator('[data-ghost]')).toHaveCount(1);
    const right = await side('right', 12);
    await slide(cdp, from, right);
    await atEnd();
    // The card was made anew in other columns on the way. The finger must still hold it.
    await touch(cdp, 'touchMove', { x: right.x - 2, y: right.y });
    await expect(page.locator('[data-ghost]')).toHaveCount(1);
    await touch(cdp, 'touchEnd');
    await expect(column('Booked').locator('li[data-id="1"]')).toBeVisible();
    await expect(page.locator('[data-ghost]')).toHaveCount(0);
  });
});

/** Drags files of the computer onto a box, as the browser does from another window. */
const dropFiles = async (
  page: Page,
  onto: Locator,
  paths: string[],
  over?: () => Promise<void>,
) => {
  const cdp = await page.context().newCDPSession(page);
  const at = await middle(onto);
  const data = { items: [], files: paths, dragOperationsMask: 1 };
  const send = (type: 'dragEnter' | 'dragOver' | 'drop') =>
    cdp.send('Input.dispatchDragEvent', { type, ...at, data });
  await send('dragEnter');
  await send('dragOver');
  await over?.();
  await send('drop');
};
/** A paste that carries files and text, as the clipboard of the computer can. */
const paste = (box: Locator, names: string[], text = '') =>
  box.evaluate(
    (element, [named, words]) => {
      const data = new DataTransfer();
      for (const name of named) data.items.add(new File(['a'], name));
      if (words) data.setData('text/plain', words);
      const event = new ClipboardEvent('paste', {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      });
      return element.dispatchEvent(event);
    },
    [names, text] as const,
  );
/** Puts a picture, and maybe text, on the clipboard of the headless browser. */
const copy = (page: Page, text?: string) =>
  page.evaluate(async (words) => {
    const canvas = new OffscreenCanvas(4, 4);
    canvas.getContext('2d')!.fillRect(0, 0, 4, 4);
    const image = await canvas.convertToBlob({ type: 'image/png' });
    await navigator.clipboard.write([
      new ClipboardItem({
        'image/png': image,
        ...(words && { 'text/plain': new Blob([words], { type: 'text/plain' }) }),
      }),
    ]);
  }, text);

const files = (names: string[]) =>
  names.map((name) => {
    const path = test.info().outputPath(name);
    writeFileSync(path, 'Item,Price\n');
    return path;
  });
const composer = async (page: Page) => {
  const stage = await open(page, 'message', 1);
  return {
    box: stage.getByLabel('Message'),
    list: stage.getByRole('list', { name: 'Attached files' }),
    stage,
  };
};

test.describe('Files from outside', () => {
  test('files dropped on the composer are attached', async ({ page }) => {
    const { box, list, stage } = await composer(page);
    await dropFiles(page, box, files(['one.csv', 'two.csv']), () =>
      expect(stage.getByText('Drop to attach')).toBeVisible(),
    );
    await expect(list).toContainText('one.csv');
    await expect(list).toContainText('two.csv');
    await expect(stage.getByText('Drop to attach')).toHaveCount(0);
    await expect(box).toHaveValue('');
  });

  test('a pasted picture is attached, and pasted text stays text', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const { box, list } = await composer(page);
    await box.focus();
    await copy(page);
    await page.keyboard.press('ControlOrMeta+v');
    await expect(list).toContainText('image.png');
    await expect(box).toHaveValue('');

    // Cells from a spreadsheet come as text and as a picture of the text.
    await copy(page, 'Bolt 3.50');
    await page.keyboard.press('ControlOrMeta+v');
    await expect(box).toHaveValue('Bolt 3.50');
    await expect(list.getByText('image.png')).toHaveCount(1);
  });

  test('pasted files are attached, also with their names as text', async ({ page }) => {
    const { box, list } = await composer(page);
    await paste(box, ['scan.pdf', 'photo.jpg'], 'scan.pdf\nphoto.jpg');
    await expect(list).toContainText('scan.pdf');
    await expect(list).toContainText('photo.jpg');
  });

  test('cells pasted into the text editor come as text, a picture asks to be described', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const stage = await open(page, 'text-editor');
    const box = stage.getByRole('textbox').first();
    await box.fill('');
    await copy(page, 'Bolt 3.50');
    await page.keyboard.press('ControlOrMeta+v');
    await expect(box).toHaveValue('Bolt 3.50');
    await expect(stage.getByRole('textbox')).toHaveCount(1);
    await copy(page);
    await page.keyboard.press('ControlOrMeta+v');
    await expect(stage.getByRole('textbox')).toHaveCount(2);
  });

  test('the file drop takes a dropped file, and refuses a wrong one', async ({ page }) => {
    const stage = await open(page, 'file-drop');
    const zone = stage.locator('.part-file-drop');
    await dropFiles(page, zone, files(['photo.png']), () =>
      expect(zone).toHaveAttribute('data-over', ''),
    );
    await expect(stage.getByRole('alert')).toContainText('photo.png does not fit');
    await expect(zone).not.toHaveAttribute('data-over');
    await dropFiles(page, zone, files(['prices.csv']));
    await expect(stage.getByText('prices.csv')).toBeVisible();
    await expect(stage.getByRole('alert')).toBeHidden();
  });
});
