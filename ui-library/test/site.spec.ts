import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import library from '../library.json' with { type: 'json' };
import order from '../src/components/order.json' with { type: 'json' };
import { ids } from './order';

const command = (...args: string[]) =>
  execFileSync('node', ['bin/ui.mjs', ...args], { encoding: 'utf8' });

test('the home shows every part, screens first', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(library.name);
  await expect(page.locator('.card')).toHaveCount(ids.length);
  await expect(page.locator('.card').first()).toContainText('Queue screen');
});

test('the menu opens a group, and the crumbs lead back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Library' }).getByText('Charts').click();
  await expect(page.locator('.card')).toHaveCount(order.Controls.Charts.length);
  await page.getByRole('link', { name: 'Bar chart' }).click();
  await expect(page.locator('.item h1').first()).toHaveText('Bar chart');
  await page
    .getByRole('navigation', { name: 'You are here' })
    .getByRole('link', { name: 'Controls' })
    .click();
  await expect(page.locator('.card')).toHaveCount(Object.values(order.Controls).flat().length);
});

test('search finds by need, from any page', async ({ page }) => {
  await page.goto('/#table');
  await expect(page.locator('.item h1').first()).toHaveText('Table');
  await page.keyboard.press('/');
  await page.keyboard.type('login page');
  await expect(page.getByLabel('Search the library')).toHaveValue('login page');
  await expect(page.locator('.card').first()).toContainText('Sign-in screen');
  await page.keyboard.press('Escape');
  await expect(page.locator('.card')).toHaveCount(ids.length);
});

test('going back returns to the same place in the list', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Accordion' }).click();
  await expect(page.locator('.item h1').first()).toHaveText('Accordion');
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(page.getByRole('link', { name: 'Accordion' })).toBeInViewport();
});

for (const half of [0, 1, 2, 3]) {
  test(`every item page shows the part and the text of the command (${half + 1} of 4)`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    const own = ids.filter((_, at) => at % 4 === half);
    const said = command('show', ...own);
    for (const id of own) {
      await page.goto(`/#${id}`);
      await expect(page.locator('.stage').first()).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Use it when' })).toBeVisible();
      await page.getByRole('button', { name: 'For agents', exact: true }).click();
      const shown = await page.locator('pre').textContent();
      expect(shown?.startsWith(`${id}\n`), id).toBe(true);
      expect(said, id).toContain(shown!.trim());
      expect(errors, id).toEqual([]);
    }
  });
}

test('copies the text, and says so', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#run');
  await page.getByRole('button', { name: 'Copy this part' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('add run --to');
  await page.getByRole('button', { name: 'Copy agent setup' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('find');
});

test('dark stays after a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await page.reload();
  await expect(page.locator('[data-part-theme]').first()).toHaveAttribute(
    'data-part-theme',
    'dark',
  );
});

for (const width of [320, 390, 980, 1440]) {
  test(`every page fits a ${width} px window`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: 900 });
    for (const place of ['', 'in/controls', ...ids]) {
      await page.goto(`/#${place}`);
      await expect(page.locator('main h1, main h2').first()).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        place,
      ).toBeLessThanOrEqual(0);
    }
  });
}
