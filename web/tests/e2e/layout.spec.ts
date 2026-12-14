import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { publishedLessonPaths, signsOnDisk } from './content-on-disk';

const LESSONS = ['bisindo', 'sibi'].flatMap(publishedLessonPaths);
const SIGN_PAGES = ['bisindo', 'sibi'].flatMap((system) => signsOnDisk(system).slice(0, 1).map((sign) => `/kamus/${system}/${sign.slug}`));
const QUIZ_PAGES = LESSONS.slice(0, 1).map((path) => `${path}/kuis`);
const PAGES = ['/', '/belajar', '/belajar/bisindo', '/belajar/sibi', ...LESSONS, ...QUIZ_PAGES, '/kamus', '/kamus?q=a&jenis=letter', ...SIGN_PAGES, '/latihan', '/tentang', '/privasi', '/masuk'];
const NOT_FOUND = '/alamat-yang-tidak-ada';

// Values from the bg token in globals.css, as the browser reports them.
const BACKGROUNDS = { light: 'rgb(250, 250, 247)', dark: 'rgb(15, 18, 22)' } as const;

async function focusedText(page: Page): Promise<string> {
  return page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
}

test.describe('keyboard', () => {
  test('the first Tab reaches a visible skip link that moves focus to the main content', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Lewati ke konten utama' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#konten')).toBeFocused();
  });

  test('header links come next in reading order and show a focus outline', async ({ page }) => {
    await page.goto('/');
    const expected = ['Lewati ke konten utama', 'isyaread', 'Belajar', 'Kamus', 'Progress', 'Tentang', 'BISINDO', 'SIBI'];
    const order: string[] = [];
    for (let i = 0; i < expected.length; i += 1) {
      await page.keyboard.press('Tab');
      order.push(await focusedText(page));
      const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
      expect(outline, `outline on "${order.at(-1)}"`).not.toBe('none');
    }
    expect(order).toEqual(expected);
  });

  test('Enter on a nav link opens the page and marks it as current', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Utama' }).getByRole('link', { name: 'Belajar' }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/belajar');
    const current = page.getByRole('navigation', { name: 'Utama' }).getByRole('link', { name: 'Belajar' });
    await expect(current).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1, name: 'Belajar' })).toBeVisible();
  });
});

test.describe('themes', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`${scheme}: the page follows the system setting`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      await expect(page.locator('body')).toHaveCSS('background-color', BACKGROUNDS[scheme]);
    });

    for (const path of [...PAGES, NOT_FOUND]) {
      test(`${scheme}: ${path} has no serious or critical axe violations`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(path);
        const results = await new AxeBuilder({ page }).analyze();
        const blocking = results.violations
          .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
          .map((violation) => `${violation.id}: ${violation.help}`);
        expect(blocking).toEqual([]);
      });
    }
  }
});

test.describe('narrow screen', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const path of [...PAGES, NOT_FOUND]) {
    test(`${path} does not scroll sideways at 360 px`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBe(0);
    });
  }
});

test('an unknown address shows the Indonesian 404 page with a way home', async ({ page }) => {
  const response = await page.goto(NOT_FOUND);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Halaman tidak ditemukan' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Kembali ke beranda' })).toBeVisible();
});

test('pages declare a site icon that is served as SVG', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('head link[rel="icon"]').first().getAttribute('href');
  expect(href).toMatch(/^\/icon\.svg/);
  const icon = await request.get(href!);
  expect(icon.status()).toBe(200);
  expect(icon.headers()['content-type']).toContain('image/svg+xml');
});
