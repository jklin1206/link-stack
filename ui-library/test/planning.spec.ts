import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const open = async (page: Page, id: string) => {
  await page.goto(`/#${id}/full`);
  return page.locator('.full');
};
const column = (stage: Locator, name: string) => stage.getByRole('region', { name, exact: true });
const card = (stage: Locator, name: string) =>
  stage.getByRole('listitem').filter({ hasText: name });
const middle = async (of: Locator) => {
  const box = (await of.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
};
const dragTo = async (page: Page, from: { x: number; y: number }, x: number, y: number) => {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 12 });
  await page.mouse.up();
};

test.describe('Board', () => {
  test('the pointer moves a card between columns, to the place where it was let go', async ({
    page,
  }) => {
    const stage = await open(page, 'board');
    const from = await middle(card(stage, 'Garden studio'));
    const to = await middle(card(stage, 'Oak stairs'));
    await dragTo(page, from, to.x, to.y - 30);
    const quoted = column(stage, 'Quoted').getByRole('listitem');
    await expect(quoted).toHaveCount(3);
    await expect(quoted.nth(1)).toContainText('Garden studio');
    await expect(column(stage, 'Quoted')).toContainText('$66,000');
    await expect(column(stage, 'Lead')).toContainText('$26,000');
  });
  test('the keyboard lifts, moves, drops and puts back', async ({ page }) => {
    const stage = await open(page, 'board');
    await card(stage, 'Kitchen refit').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await expect(stage.getByText('Kitchen refit: Quoted, place 2 of 3.')).toBeAttached();
    await page.keyboard.press('Space');
    await expect(column(stage, 'Quoted').getByRole('listitem').nth(1)).toContainText('Kitchen');
    await expect(card(stage, 'Kitchen refit')).toBeFocused();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await expect(column(stage, 'Quoted').getByText('Kitchen refit')).toBeVisible();
    await expect(column(stage, 'Agreed').getByRole('listitem')).toHaveCount(1);
  });
  test('a target asks why, and Cancel keeps the card', async ({ page }) => {
    const stage = await open(page, 'board');
    await stage.getByRole('button', { name: 'Move Oak stairs' }).click();
    await page.getByRole('menuitem', { name: 'Lost' }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(card(stage, 'Oak stairs')).toBeVisible();
    await stage.getByRole('button', { name: 'Move Oak stairs' }).click();
    await page.getByRole('menuitem', { name: 'Lost' }).click();
    await page.getByRole('radio', { name: 'Timing' }).click();
    await page.getByRole('button', { name: 'Mark lost' }).click();
    await expect(card(stage, 'Oak stairs')).toHaveCount(0);
  });
  test('on a phone one column shows, and the switcher changes it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const stage = await open(page, 'board');
    await expect(card(stage, 'Oak stairs')).toBeHidden();
    await stage.getByRole('button', { name: /^Quoted/ }).click();
    await expect(card(stage, 'Oak stairs')).toBeVisible();
    await stage.getByRole('button', { name: 'Move Oak stairs' }).click();
    await page.getByRole('menuitem', { name: 'Booked' }).click();
    await expect(stage.getByRole('button', { name: /^Booked/ })).toContainText('2');
  });
});

const visit = (stage: Locator, name: string) =>
  stage.getByRole('button', { name: new RegExp(`^${name},`) });

test.describe('Day calendar', () => {
  test('a drag moves a visit in steps of 15 minutes, and Undo brings it back', async ({ page }) => {
    const stage = await open(page, 'day-calendar');
    const from = await middle(visit(stage, 'George Hall'));
    await dragTo(page, from, from.x, from.y + 33);
    await expect(visit(stage, 'George Hall')).toHaveAccessibleName(/2:30 – 3:15 PM/);
    await stage.getByRole('button', { name: 'Undo' }).click();
    await expect(visit(stage, 'George Hall')).toHaveAccessibleName(/2:00 – 2:45 PM/);
  });
  test('the keyboard moves a visit to another person and says the time', async ({ page }) => {
    const stage = await open(page, 'day-calendar');
    await visit(stage, 'George Hall').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await expect(stage.getByText(/2:15 – 3:00 PM, .*Ivo Marsh/)).toBeAttached();
    await page.keyboard.press('Space');
    await expect(visit(stage, 'George Hall')).toHaveAccessibleName(/2:15 – 3:00 PM, Ivo Marsh/);
    await expect(visit(stage, 'George Hall')).toBeFocused();
  });
  test('time off refuses a visit and says why', async ({ page }) => {
    const stage = await open(page, 'day-calendar');
    await visit(stage, 'George Hall').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await expect(stage.getByRole('alert')).toContainText('Sam Weil is off then.');
    await expect(visit(stage, 'George Hall')).toHaveAccessibleName(/Ana Duarte/);
  });
  test('a press on empty time adds, and so does Enter on a column', async ({ page }) => {
    const stage = await open(page, 'day-calendar');
    const space = (await stage
      .getByRole('group', { name: /^Ana Duarte, Thursday/ })
      .boundingBox())!;
    const lunch = (await visit(stage, 'George Hall').boundingBox())!;
    await page.mouse.click(space.x + 40, lunch.y + 80);
    await expect(visit(stage, 'New visit')).toHaveCount(1);
    await stage.getByRole('group', { name: /^Sam Weil, Thursday/ }).focus();
    await page.keyboard.press('Enter');
    await expect(visit(stage, 'New visit')).toHaveCount(2);
  });
  test('week, list, and one person at a time on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const stage = await open(page, 'day-calendar');
    await expect(visit(stage, 'Tom Okafor')).toBeHidden();
    await stage.getByRole('button', { name: /Ivo/ }).click();
    await expect(visit(stage, 'Tom Okafor')).toBeVisible();
    await stage.getByRole('radio', { name: 'List' }).check();
    await expect(stage.getByRole('listitem')).toHaveCount(9);
    await stage.getByRole('radio', { name: 'Week' }).check();
    await stage.getByRole('button', { name: /Friday, January 15/ }).click();
    await stage.getByRole('button', { name: /Ana/ }).click();
    await expect(visit(stage, 'Elif Demir')).toBeVisible();
  });
});

test.describe('Booking', () => {
  test('service, person, time, details, booked, and back keeps the answers', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const stage = await open(page, 'booking-screen');
    const go = () => stage.getByRole('button', { name: /^(Continue|Book it)$/ }).click();
    await stage.getByRole('button', { name: /Cut and finish/ }).click();
    await go();
    await stage.getByRole('button', { name: /Sam Weil/ }).click();
    await go();
    await stage.getByRole('radio', { name: /Friday/ }).click();
    await stage.getByRole('button', { name: '10:30 AM' }).click();
    await go();
    await go();
    await expect(stage.getByText('Type your name.')).toBeVisible();
    await stage.getByLabel('Name').fill('Maya Lindqvist');
    await stage.getByLabel('Phone').fill('0151 234 5678');
    await stage.getByRole('button', { name: 'Back' }).click();
    await expect(stage.getByRole('button', { name: '10:30 AM' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await go();
    await expect(stage.getByLabel('Name')).toHaveValue('Maya Lindqvist');
    await go();
    await expect(stage.getByRole('status').filter({ hasText: 'Booked' })).toBeVisible();
  });
  test('slot picker: arrows move the day, and a full day offers the waitlist', async ({ page }) => {
    const stage = await open(page, 'slot-picker');
    await stage.getByRole('radio', { name: /Thursday/ }).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(stage.getByText('Saturday, January 16 is full')).toBeVisible();
    await stage.getByRole('button', { name: 'Join the waitlist' }).click();
    await expect(stage.getByText('You are on the waitlist')).toBeVisible();
    await stage.getByRole('button', { name: /Next free/ }).click();
    await stage.getByRole('button', { name: 'Show month' }).click();
    await stage.getByRole('button', { name: /January 14/ }).click();
    await expect(stage.getByRole('button', { name: '10:00 AM Staff meeting' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});

test.describe('Numbers, stars and hours', () => {
  test('rating: the mouse and the arrows choose a star', async ({ page }) => {
    const stage = await open(page, 'rating');
    await stage.getByRole('radio', { name: '4 of 5, Good' }).click({ force: true });
    await expect(stage.getByRole('radio', { name: '4 of 5, Good' })).toBeChecked();
    await page.keyboard.press('ArrowRight');
    await expect(stage.getByRole('radio', { name: '5 of 5, Excellent' })).toBeChecked();
  });
  test('heat grid: arrows read each hour', async ({ page }) => {
    const stage = await open(page, 'heat-grid');
    await stage.getByRole('button', { name: /^Mon 9 AM/ }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(stage.getByRole('status')).toContainText('Mon 10 AM');
    await page.keyboard.press('ArrowDown');
    await expect(stage.getByRole('status')).toContainText('Tue 10 AM');
    await expect(stage.getByRole('table', { name: 'Busiest hours' })).toBeAttached();
  });
  test('hours: a day copies to others, and an overlap says so', async ({ page }) => {
    const stage = await open(page, 'hours-editor');
    await stage.getByRole('button', { name: 'Copy Monday to other days' }).click();
    await page.getByRole('menuitem', { name: 'Monday to Friday' }).click();
    await expect(stage.getByRole('button', { name: /on Thursday/ })).toHaveCount(3);
    await stage.getByRole('switch', { name: 'Saturday' }).click();
    await expect(stage.getByRole('button', { name: 'Remove 9:00 AM on Saturday' })).toBeVisible();
    await stage.getByRole('combobox', { name: 'Monday from' }).nth(1).click();
    await page.getByRole('option', { name: '12:00 PM' }).click();
    await expect(stage.getByRole('alert')).toContainText('This overlaps');
    await expect(stage.getByText('1 booked day is in this time')).toBeVisible();
  });
  test('tab bar in the frame: places and More on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const stage = await open(page, 'app-frame');
    const bar = stage.getByRole('navigation', { name: 'Harbor Tooling places' });
    await expect(bar.getByRole('link')).toHaveCount(4);
    await bar.getByRole('link', { name: 'More' }).click();
    await expect(page.getByRole('link', { name: 'Suppliers' })).toBeVisible();
  });
});
