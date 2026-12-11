import { expect, test } from '@playwright/test';
import { firstPublishedLesson } from './content-on-disk';

test('home page loads in Indonesian', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await expect(page.getByRole('heading', { level: 1, name: 'isyaread' })).toBeVisible();
});

const lesson = firstPublishedLesson('bisindo');

test('a new visitor reaches the first lesson in three clicks', async ({ page }) => {
  test.skip(!lesson, 'needs a published BISINDO lesson');
  await page.goto('/');

  // The home page has its own system cards, so each step waits for the new page before the next click.
  await page.getByRole('link', { name: 'Mulai belajar' }).click();
  await expect(page).toHaveURL('/belajar');
  await page.getByRole('link', { name: 'Bahasa Isyarat Indonesia' }).click();
  await expect(page).toHaveURL('/belajar/bisindo');
  await page.getByRole('link', { name: lesson?.title, exact: true }).click();

  await expect(page).toHaveURL(lesson?.path ?? '');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson?.title ?? '');
});

test('a returning visitor can continue the lesson in progress from the home page', async ({ page }) => {
  test.skip(!lesson, 'needs a published BISINDO lesson');
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Lanjutkan' })).toHaveCount(0);

  await page.goto(lesson?.path ?? '');
  // The lesson is marked in progress by an effect after hydration, so wait for the write itself.
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem('isyarat:v1:progress'))).not.toBeNull();
  await page.goto('/');

  const card = page.getByRole('region', { name: 'Lanjutkan' });
  await card.getByRole('link', { name: lesson?.title, exact: true }).click();
  await expect(page).toHaveURL(lesson?.path ?? '');
});
