import { expect, test } from '@playwright/test';
import { modulesOnDisk } from './content-on-disk';

test.describe('learn', () => {
  test('the learn page offers both systems', async ({ page }) => {
    await page.goto('/belajar');

    await page.getByRole('link', { name: 'Bahasa Isyarat Indonesia' }).click();
    await expect(page).toHaveURL('/belajar/bisindo');
    await page.goBack();
    await page.getByRole('link', { name: 'Sistem Isyarat Bahasa Indonesia' }).click();
    await expect(page).toHaveURL('/belajar/sibi');
  });

  for (const system of ['bisindo', 'sibi']) {
    test(`the ${system} page lists its modules, linking published lessons only`, async ({ page }) => {
      const modules = modulesOnDisk(system);
      // Demo mode opens every lesson, so each published one has its link (locks are the next test).
      await page.goto(`/belajar/${system}?demo=1`);

      if (modules.length === 0) {
        await expect(page.getByText(/belum tersedia/)).toBeVisible();
        return;
      }
      await expect(page.getByRole('heading', { level: 2 })).toHaveText(
        modules.map((entry) => `${entry.code.toUpperCase()} · ${entry.title}`),
      );
      for (const lesson of modules.flatMap((entry) => entry.lessons)) {
        const link = page.getByRole('link', { name: lesson.title, exact: true });
        if (lesson.published) {
          await expect(link).toHaveAttribute('href', `/belajar/${system}/${lesson.slug}?demo=1`);
        } else {
          await expect(link).toHaveCount(0);
          await expect(page.getByRole('heading', { level: 3, name: lesson.title, exact: true })).toBeVisible();
        }
      }
      const unpublished = modules.flatMap((entry) => entry.lessons).filter((lesson) => !lesson.published).length;
      await expect(page.getByText('Segera hadir', { exact: true })).toHaveCount(unpublished);
    });
  }

  test('a lesson stays locked until the lesson before it is passed', async ({ page }) => {
    const lessons = (modulesOnDisk('bisindo')[0]?.lessons ?? []).filter((lesson) => lesson.published);
    test.skip(lessons.length < 2, 'needs two published lessons in the first BISINDO module');
    const [first, second] = lessons as [(typeof lessons)[0], (typeof lessons)[0]];
    const card = (title: string) => page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3, name: title, exact: true }) });

    await page.goto('/belajar/bisindo');
    await expect(card(first.title).getByText('Terbuka')).toBeVisible();
    await expect(card(second.title).getByText('Terkunci', { exact: true })).toBeVisible();
    await expect(card(second.title).getByText(`Lulus kuis ${first.title} untuk membuka pelajaran ini.`)).toBeVisible();
    await expect(page.getByRole('link', { name: second.title, exact: true })).toHaveCount(0);

    await page.evaluate((slug) => {
      const at = new Date().toISOString();
      const progress = { lessons: { [slug]: { status: 'passed', updatedAt: at, bestScore: 9 } }, signs: {} };
      window.localStorage.setItem('isyarat:v1:progress', JSON.stringify(progress));
    }, first.slug);
    await page.reload();
    await expect(card(first.title).getByText('Lulus', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: second.title, exact: true })).toHaveAttribute('href', `/belajar/bisindo/${second.slug}`);
  });

  test('a locked lesson opened from its address says so and stays locked', async ({ page }) => {
    const lessons = (modulesOnDisk('bisindo')[0]?.lessons ?? []).filter((lesson) => lesson.published);
    test.skip(lessons.length < 2, 'needs two published lessons in the first BISINDO module');
    const [first, second] = lessons as [(typeof lessons)[0], (typeof lessons)[0]];
    const notice = page.getByText('Pelajaran ini masih terkunci.');

    for (const path of [`/belajar/bisindo/${second.slug}`, `/belajar/bisindo/${second.slug}/kuis`]) {
      await page.goto(path);
      await expect(notice).toBeVisible();
      await expect(page.getByRole('link', { name: `Buka ${first.title}` })).toHaveAttribute('href', `/belajar/bisindo/${first.slug}`);
    }
    // The visits above did not unlock it.
    await page.goto('/belajar/bisindo');
    await expect(page.getByText(`Lulus kuis ${first.title} untuk membuka pelajaran ini.`)).toBeVisible();
    await expect(page.getByRole('link', { name: second.title, exact: true })).toHaveCount(0);

    await page.goto('/belajar/bisindo?demo=1');
    await page.getByRole('link', { name: second.title, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: second.title })).toBeVisible();
    await expect(notice).toHaveCount(0);
  });

  test('the chosen system is remembered and shown in the header after a reload', async ({ page }) => {
    await page.goto('/belajar/sibi');
    const switcher = page.getByRole('navigation', { name: 'Sistem isyarat' });
    await expect(switcher.getByRole('link', { name: 'SIBI' })).toHaveAttribute('aria-current', 'true');

    await page.goto('/belajar');
    await expect(switcher.getByRole('link', { name: 'SIBI' })).toHaveAttribute('aria-current', 'true');

    await switcher.getByRole('link', { name: 'BISINDO' }).click();
    await expect(page).toHaveURL('/belajar/bisindo');
    await page.reload();
    await expect(switcher.getByRole('link', { name: 'BISINDO' })).toHaveAttribute('aria-current', 'true');
    await expect(switcher.getByRole('link', { name: 'SIBI' })).not.toHaveAttribute('aria-current');
  });

  test('an unknown system shows the not-found page and is kept out of search results', async ({ page }) => {
    await page.goto('/belajar/asl');

    await expect(page.getByRole('heading', { level: 1, name: 'Halaman tidak ditemukan' })).toBeVisible();
    // Next.js 16.5.1 writes the tag twice here (streamed head and not-found boundary); one is enough.
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
  });
});
