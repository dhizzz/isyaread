import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

type ModuleFile = {
  code: string;
  title: string;
  order: number;
  lessons: { slug: string; title: string; published: boolean }[];
};

// Expectations come from the content files themselves, so the checks stay right when lessons are published.
function modulesOnDisk(system: string): ModuleFile[] {
  const folder = new URL(`../../../content/modules/${system}/`, import.meta.url);
  let files: string[];
  try {
    files = readdirSync(folder).filter((name) => name.endsWith('.json'));
  } catch {
    return [];
  }
  return files
    .map((name) => JSON.parse(readFileSync(new URL(name, folder), 'utf8')) as ModuleFile)
    .sort((a, b) => a.order - b.order);
}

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
      await page.goto(`/belajar/${system}`);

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
          await expect(link).toHaveAttribute('href', `/belajar/${system}/${lesson.slug}`);
        } else {
          await expect(link).toHaveCount(0);
          await expect(page.getByRole('heading', { level: 3, name: lesson.title, exact: true })).toBeVisible();
        }
      }
      const unpublished = modules.flatMap((entry) => entry.lessons).filter((lesson) => !lesson.published).length;
      await expect(page.getByText('Segera hadir', { exact: true })).toHaveCount(unpublished);
    });
  }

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
