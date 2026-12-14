import { expect, test, type Page } from '@playwright/test';
import { firstPublishedLesson, publishedLessonPaths, signsOnDisk } from './content-on-disk';
import { EMBED_HOST, fakeYouTube } from './fake-youtube';

const lesson = firstPublishedLesson('bisindo');
const LESSONS = ['bisindo', 'sibi'].flatMap(publishedLessonPaths);
const SIGN_PAGES = ['bisindo', 'sibi'].flatMap((system) => signsOnDisk(system).slice(0, 1).map((sign) => `/kamus/${system}/${sign.slug}`));
const QUIZ_PAGES = LESSONS.slice(0, 1).map((path) => `${path}/kuis`);
const PAGES = ['/', '/belajar', '/belajar/bisindo', '/belajar/sibi', ...LESSONS, ...QUIZ_PAGES, '/kamus', '/kamus?q=a&jenis=letter', ...SIGN_PAGES, '/ulang', '/progress', '/latihan', '/tentang', '/privasi', '/masuk', '/akun'];
const NOT_FOUND = '/alamat-yang-tidak-ada';

/** Collects every CSP violation the page reports, from before its first script runs. */
async function recordViolations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __cspViolations: string[] }).__cspViolations = seen;
    document.addEventListener('securitypolicyviolation', (event) => {
      seen.push(`${event.effectiveDirective}: ${event.blockedURI} (${event.sourceFile}:${event.lineNumber})`);
    });
  });
}

async function violations(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __cspViolations: string[] }).__cspViolations);
}

test('every response carries the brief §18 headers, with the CSP enforced', async ({ request }) => {
  for (const path of ['/', lesson?.path ?? '/belajar', NOT_FOUND]) {
    const headers = (await request.get(path)).headers();

    expect(headers['permissions-policy'], path).toBe('camera=(self), microphone=()');
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['x-frame-options'], path).toBe('DENY');
    expect(headers['content-security-policy'], path).toContain("default-src 'self'");
    expect(headers['content-security-policy-report-only'], path).toBeUndefined();
  }
});

test('the violation recorder notices a load the policy does not allow', async ({ page }) => {
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await recordViolations(page);
  await page.goto('/');

  await page.evaluate(() => {
    new Image().src = 'https://example.com/pixel.png';
  });

  await expect
    .poll(() => violations(page))
    .toEqual(expect.arrayContaining([expect.stringContaining('img-src: https://example.com/pixel.png')]));
});

test('no page breaks the policy', async ({ page }) => {
  await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
  await recordViolations(page);

  for (const path of [...PAGES, NOT_FOUND]) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await violations(page), path).toEqual([]);
  }
});

test('the video player loads within the policy and sends the site origin as referrer', async ({ page, baseURL }) => {
  const first = lesson?.signs[0];
  test.skip(!lesson || !first, 'needs a published BISINDO lesson');
  await fakeYouTube(page);
  await recordViolations(page);
  const embed = page.waitForRequest((request) => new URL(request.url()).hostname === EMBED_HOST);
  await page.goto(lesson?.path ?? '');

  await page.getByRole('button', { name: `Putar video isyarat ${first?.gloss}` }).click();

  await expect(page.getByRole('button', { name: 'Jeda' })).toBeVisible();
  // YouTube answers error 153 when the embed request comes without the embedding site (brief §18).
  expect((await embed).headers()['referer']).toBe(`${baseURL}/`);
  await page.waitForLoadState('networkidle');
  expect(await violations(page)).toEqual([]);
});
