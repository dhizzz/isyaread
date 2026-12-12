import { expect, test } from '@playwright/test';
import { firstPublishedLesson, signsOnDisk } from './content-on-disk';

const lesson = firstPublishedLesson('bisindo');

test('the about page credits every video source in the content', async ({ page }) => {
  await page.goto('/tentang');
  const credits = page.getByRole('region', { name: 'Kredit' });

  const sources = [...signsOnDisk('bisindo'), ...signsOnDisk('sibi')].map((sign) => sign.source);
  for (const source of sources) {
    if (!source.url || !source.title) continue;
    await expect(credits.getByRole('link', { name: source.title, exact: true }).first()).toHaveAttribute('href', source.url);
  }
});

test('the privacy page deletes stored progress after a confirmation', async ({ page }) => {
  test.skip(!lesson, 'needs a published BISINDO lesson');
  await page.goto(lesson?.path ?? '');
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem('isyarat:v1:progress'))).not.toBeNull();

  await page.goto('/privasi');
  await page.getByRole('button', { name: 'Hapus data isyaread di browser ini' }).click();
  await expect(page.getByRole('button', { name: 'Ya, hapus' })).toBeFocused();
  await page.getByRole('button', { name: 'Ya, hapus' }).click();

  await expect(page.getByRole('status').filter({ hasText: 'sudah dihapus' })).toBeVisible();
  const keys = await page.evaluate(() => Object.keys(window.localStorage).filter((key) => key.startsWith('isyarat:')));
  expect(keys).toEqual([]);
  await page.goto('/belajar/bisindo');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: lesson?.title, exact: true }) });
  await expect(card.getByText('Terbuka')).toBeVisible();
});

test('browsing as a guest sets no cookies (privacy page claim)', async ({ page, context }) => {
  // YouTube is never pressed here, so only this site's own pages are visited.
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  for (const path of ['/', '/belajar', '/belajar/bisindo', lesson?.path ?? '/belajar', '/kamus', '/tentang', '/privasi', '/masuk']) {
    await page.goto(path);
  }

  expect(await context.cookies()).toEqual([]);
});
