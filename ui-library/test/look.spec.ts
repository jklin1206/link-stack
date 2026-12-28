import { expect, test } from '@playwright/test';
import { ids } from './order';

const textBelowContrast = () => {
  const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const rgba = (color: string) => {
    paint.clearRect(0, 0, 1, 1);
    paint.fillStyle = color;
    paint.fillRect(0, 0, 1, 1);
    return [...paint.getImageData(0, 0, 1, 1).data] as [number, number, number, number];
  };
  const light = (color: string) => {
    const [r, g, b] = rgba(color).map((c) =>
      c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4,
    ) as [number, number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const behind = (el: Element | null): string => {
    if (!el) return 'white';
    const color = getComputedStyle(el).backgroundColor;
    return rgba(color)[3] === 255 ? color : behind(el.parentElement);
  };
  return [...document.querySelectorAll('.part-panel *, .part-box *, .part-sent *')]
    .filter((el) =>
      [...el.childNodes].some((node) => node.nodeType === 3 && node.nodeValue?.trim()),
    )
    .filter((el) => !el.closest(':disabled, [aria-busy], .part-rolling'))
    .map((el) => {
      const [low, high] = [light(getComputedStyle(el).color), light(behind(el))].sort(
        (a, b) => a - b,
      ) as [number, number];
      return { text: el.textContent?.slice(0, 40), ratio: (high + 0.05) / (low + 0.05) };
    })
    .filter(({ ratio }) => ratio < 4.5);
};

for (const theme of ['light', 'dark']) {
  for (const accent of ['', '#0b6e4f', '#ffd400', '#7a7a7a', '#101010', '#f5f5f5', '#e4002b']) {
    test(`text is readable: ${theme}, accent ${accent || 'none'}`, async ({ page }) => {
      await page.goto(`/test/states.html?theme=${theme}&accent=${encodeURIComponent(accent)}`);
      await expect(page.locator('section[data-state]')).toHaveCount(ids.length + 21);
      await page.locator('[data-state=message] textarea').fill('Hello');
      await page.locator('[data-state=message] textarea').press('Enter');
      await page.locator('[data-state=question] input').first().click();
      await page.waitForTimeout(250);
      expect(await page.evaluate(textBelowContrast)).toEqual([]);
    });
  }
}

test('a client accent colors the buttons, and its corners follow', async ({ page }) => {
  await page.goto('/test/states.html?state=queue&accent=%230b6e4f');
  const send = page.getByRole('button', { name: 'Send Nitrile gloves' });
  await expect(send).toHaveCSS('background-color', 'rgb(11, 110, 79)');
  await expect(send).toHaveCSS('border-radius', '4px');
});

test('the system theme follows the computer', async ({ page }) => {
  await page.goto('/test/states.html?state=queue&theme=system');
  const theme = page.locator('[data-part-theme]');
  await expect(theme).toHaveAttribute('data-part-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(theme).toHaveAttribute('data-part-theme', 'dark');
});
