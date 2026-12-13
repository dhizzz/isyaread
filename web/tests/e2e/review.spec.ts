import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { firstPublishedLesson } from './content-on-disk';
import { fakeYouTube } from './fake-youtube';

const lesson = firstPublishedLesson('bisindo');
const sign = lesson?.signs[0];

/** Stores guest progress with one sign in the review queue at the given stage and due date. */
async function storeQueue(page: Page, dueOn: string, stage = 0) {
  await page.goto('/');
  await page.evaluate(
    ({ slug, dueOn, stage }) => {
      const progress = { lessons: {}, signs: {}, reviews: { [slug]: { stage, dueOn, doneAt: null } } };
      window.localStorage.setItem('isyarat:v1:progress', JSON.stringify(progress));
    },
    { slug: sign!.slug, dueOn, stage },
  );
}

const storedReviews = (page: Page) =>
  page.evaluate(() => JSON.parse(window.localStorage.getItem('isyarat:v1:progress') ?? '{}').reviews as Record<string, unknown>);

test.describe('review queue with a faked date', () => {
  test.skip(!sign, 'no published lesson yet');

  test('an empty day names the next review date, in Jakarta time', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-13T10:00:00+07:00'));
    await storeQueue(page, '2026-12-14');
    await page.goto('/ulang');
    await expect(page.getByText('Tidak ada ulangan hari ini.')).toBeVisible();
    await expect(page.getByText('Ulangan berikutnya: Senin, 14 Desember 2026.')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test('a due sign is asked, and a right answer moves it to stage 1, due in 3 days', async ({ page }) => {
    await fakeYouTube(page);
    await page.clock.setFixedTime(new Date('2026-12-14T08:00:00+07:00'));
    await storeQueue(page, '2026-12-14');

    await page.goto('/');
    await expect(page.getByText('1 isyarat perlu diulang hari ini.')).toBeVisible();
    await page.getByRole('link', { name: 'Mulai ulangan' }).click();

    await expect(page).toHaveURL('/ulang');
    await expect(page.getByRole('heading', { name: 'Isyarat 1 dari 1' })).toBeVisible();
    await page.getByRole('radio', { name: sign!.gloss, exact: true }).check();
    await page.getByRole('button', { name: 'Periksa' }).click();
    await expect(page.getByText('Benar.', { exact: true })).toBeVisible();
    await expect.poll(() => storedReviews(page)).toEqual({ [sign!.slug]: { stage: 1, dueOn: '2026-12-17', doneAt: null } });

    await page.getByRole('button', { name: 'Selesai' }).click();
    await expect(page.getByText('Benar 1 dari 1. Isyarat yang salah muncul lagi besok.')).toBeVisible();
  });
});
