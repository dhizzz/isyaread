import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { firstPublishedLesson, publishedLessonPaths } from './content-on-disk';

const lesson = firstPublishedLesson('bisindo');

test.describe('progress page', () => {
  test.skip(lesson === null, 'no published lesson yet');

  test('is reached from the header and shows stored progress', async ({ page }) => {
    await page.goto('/');
    await page.evaluate((slug) => {
      const at = new Date().toISOString();
      const progress = {
        lessons: { [slug]: { status: 'passed', updatedAt: at, bestScore: 9 } },
        signs: {},
        quizzes: [{ lessonSlug: slug, score: 9, total: 10, passed: true, createdAt: at }],
      };
      window.localStorage.setItem('isyarat:v1:progress', JSON.stringify(progress));
    }, lesson!.slug);

    await page.getByRole('navigation', { name: 'Utama' }).getByRole('link', { name: 'Progress' }).click();
    await expect(page).toHaveURL('/progress');
    const total = publishedLessonPaths('bisindo').length;
    await expect(page.getByRole('region', { name: 'Pelajaran lulus' }).getByText(`1 dari ${total}`)).toBeVisible();
    await expect(page.getByRole('region', { name: 'Riwayat kuis' }).getByText('Skor 9 dari 10, lulus')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
});
