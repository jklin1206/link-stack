import { expect, test, type Locator, type Page } from '@playwright/test';

const open = async (page: Page, id: string, nth = 0) => {
  await page.goto(`/#${id}`);
  return page.locator('.stage').nth(nth);
};
/** How far each edge fades, in pixels. */
const fades = (box: Locator) =>
  box.evaluate((el) => {
    const style = getComputedStyle(el);
    const read = (name: string) => parseFloat(style.getPropertyValue(name));
    const of = (name: string) => Math.round(read(name) * read('--part-scrolls'));
    return [of('--part-more-above'), of('--part-more-below')];
  });
const scrollTo = (box: Locator, where: number) =>
  box.evaluate((el, share) => {
    el.scrollTop = (el.scrollHeight - el.clientHeight) * share;
  }, where);

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test.describe(`Soft edges, motion ${reducedMotion}`, () => {
    test.use({ contextOptions: { reducedMotion }, viewport: { width: 390, height: 420 } });

    test('a drawer fades only where there is more', async ({ page }) => {
      const stage = await open(page, 'drawer');
      await stage.getByRole('button').first().click();
      const body = page.locator('.part-drawer .part-body');
      await expect(body).toBeVisible();
      await body.evaluate((el) => {
        const long = document.createElement('div');
        long.style.height = '900px';
        el.append(long);
      });
      await expect.poll(() => fades(body)).toEqual([0, 24]);
      await scrollTo(body, 0.5);
      await expect.poll(() => fades(body)).toEqual([24, 24]);
      await scrollTo(body, 1);
      await expect.poll(() => fades(body)).toEqual([24, 0]);
      await body.evaluate((el) => el.lastElementChild!.remove());
      await body.evaluate((el) => ((el as HTMLElement).style.flex = 'none'));
      await expect.poll(() => fades(body)).toEqual([0, 0]);
    });
  });
}

test.describe('On a phone', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    contextOptions: { reducedMotion: 'reduce' },
  });

  test('a chat at its newest line fades above, not below', async ({ page }) => {
    const stage = await open(page, 'conversation', 1);
    const talk = stage.locator('.part-conversation');
    await talk.evaluate((el) => (el.style.height = '200px'));
    await scrollTo(talk, 1);
    await expect.poll(() => fades(talk)).toEqual([24, 0]);
  });

  test('the buttons for chosen rows share one line under the count', async ({ page }) => {
    await page.goto('/test/states.html?state=table-choose&wide=342');
    await page.getByRole('checkbox', { name: 'Choose Kestrel Supply' }).click();
    const bar = page.getByRole('toolbar', { name: 'Chosen items' });
    await expect(bar.getByRole('button', { name: 'Assign' })).toBeVisible();
    const [count, ...ends] = await bar.evaluate((el) =>
      [el.firstElementChild!, ...el.querySelectorAll(':scope > .part-button')].map((each) =>
        Math.round(each.getBoundingClientRect().bottom),
      ),
    );
    expect(new Set(ends).size).toBe(1);
    expect(ends[0]).toBeGreaterThan(count!);
  });

  test('a long title takes two lines, and the buttons go under it', async ({ page }) => {
    const bar = page.locator('.part-top-bar').filter({ hasText: 'Winter stock count' });
    await open(page, 'top-bar');
    const title = bar.getByRole('heading');
    const done = bar.getByRole('button', { name: 'Finish count' });
    const [name, button] = [(await title.boundingBox())!, (await done.boundingBox())!];
    expect(button.y).toBeGreaterThan(name.y + name.height);
    expect(await title.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    const short = page.locator('.part-top-bar').filter({ hasText: 'New order' });
    const [orders, add] = [
      (await short.getByRole('heading').boundingBox())!,
      (await short.getByRole('button', { name: 'New order' }).boundingBox())!,
    ];
    expect(Math.abs(orders.y + orders.height / 2 - add.y - add.height / 2)).toBeLessThan(4);
  });
});

test('a title and its buttons stay on one line when there is room', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await open(page, 'top-bar');
  const bar = page.locator('.part-top-bar').filter({ hasText: 'Winter stock count' });
  // The page of the library gives it 400 pixels.
  await bar.evaluate((el) => Object.assign(el.style, { position: 'fixed', inset: '0 0 auto' }));
  const title = (await bar.getByRole('heading').boundingBox())!;
  const done = (await bar.getByRole('button', { name: 'Finish count' }).boundingBox())!;
  expect(done.y).toBeLessThan(title.y + title.height);
});

test('a word in a narrow table never breaks, also inside a chat', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const stage = await open(page, 'table');
  await stage.evaluate((el) => (el.style.overflowWrap = 'anywhere'));
  const cells = stage.locator('td[data-pin]');
  await expect(cells.first()).toBeVisible();
  for (const width of await cells.evaluateAll((all) => all.map((el) => el.clientWidth)))
    expect(width).toBeGreaterThanOrEqual(84);
});
