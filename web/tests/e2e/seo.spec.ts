import { expect, test, type Page } from '@playwright/test';
import { publishedLessonPaths, signsOnDisk } from './content-on-disk';

const LESSONS = ['bisindo', 'sibi'].flatMap(publishedLessonPaths);
const SIGN_PAGES = ['bisindo', 'sibi'].flatMap((system) => signsOnDisk(system).map((sign) => `/kamus/${system}/${sign.slug}`));
const PAGES = ['/', '/belajar', '/belajar/bisindo', '/belajar/sibi', ...LESSONS, ...LESSONS.slice(0, 1).map((path) => `${path}/kuis`), '/kamus', ...SIGN_PAGES.slice(0, 2), '/ulang', '/progress', '/tentang', '/privasi', '/masuk', '/akun'];

const meta = (page: Page, key: string) => page.locator(`head meta[property="${key}"], head meta[name="${key}"]`).first();

/** Metadata URLs are absolute on the production host; the path is what this test server can answer. */
const pathOf = (url: string) => {
  const parsed = new URL(url);
  return `${parsed.pathname}${parsed.search}`;
};

for (const path of PAGES) {
  test(`${path} has a title, description, and a link preview picture that loads`, async ({ page, request }) => {
    await page.goto(path);
    await expect(meta(page, 'og:title')).toHaveAttribute('content', /isyaread/);
    await expect(meta(page, 'og:description')).toHaveAttribute('content', /\S/);
    await expect(meta(page, 'description')).toHaveAttribute('content', /\S/);
    await expect(meta(page, 'og:site_name')).toHaveAttribute('content', 'isyaread');
    await expect(meta(page, 'og:locale')).toHaveAttribute('content', 'id_ID');
    await expect(meta(page, 'twitter:card')).toHaveAttribute('content', 'summary_large_image');
    await expect(meta(page, 'og:image:alt')).toHaveAttribute('content', /\S/);

    const image = await meta(page, 'og:image').getAttribute('content');
    expect(image, 'og:image').not.toBeNull();
    const response = await request.get(pathOf(image!));
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
  });
}

test('a sign page shares its own picture, labelled with its system', async ({ page }) => {
  test.skip(SIGN_PAGES.length === 0, 'no signs in content/ yet');
  const path = SIGN_PAGES[0]!;
  await page.goto(path);
  await expect(meta(page, 'og:image')).toHaveAttribute('content', new RegExp(`${path}/opengraph-image`));
  await expect(meta(page, 'og:image:alt')).toHaveAttribute('content', /^Kartu (BISINDO|SIBI) bertuliskan /);
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${path}$`));
});

test('the sitemap lists the public pages and every sign, and leaves out login', async ({ request }) => {
  const body = await (await request.get('/sitemap.xml')).text();
  const paths = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => pathOf(match[1]!));
  expect(paths).toEqual(expect.arrayContaining(['/', '/belajar', '/kamus', '/tentang', '/privasi', ...LESSONS, ...SIGN_PAGES]));
  expect(paths.some((path) => path.startsWith('/masuk') || path.startsWith('/auth'))).toBe(false);
});

test('robots.txt allows the site, keeps crawlers out of /auth, and points at the sitemap', async ({ request }) => {
  const body = await (await request.get('/robots.txt')).text();
  expect(body).toContain('Allow: /');
  expect(body).toContain('Disallow: /auth/');
  expect(body).toMatch(/Sitemap: \S+\/sitemap\.xml/);
});

test('the not-found page stays out of search results', async ({ page }) => {
  await page.goto('/alamat-yang-tidak-ada');
  await expect(page.locator('head meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
});
