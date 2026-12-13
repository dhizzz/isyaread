import { expect, test, type Page } from '@playwright/test';

// CI builds with placeholder Supabase settings (ci.yml) and a local run reads web/.env.local. Without either, the site
// runs for guests only (U32) and these checks do not apply, which only a local run may skip.
async function skipUnlessConfigured(page: Page): Promise<void> {
  await page.goto('/masuk');
  // The login panel streams in after the prerendered shell, so wait for one of its two final states.
  const button = page.getByRole('link', { name: 'Masuk dengan Google' });
  await expect(button.or(page.getByText('Masuk belum bisa dipakai di server ini'))).toBeVisible();
  const configured = await button.isVisible();
  test.skip(!configured && !process.env.CI, 'login is not set up in this environment');
  expect(configured, 'login must be set up in CI').toBe(true);
}

test('a guest finds Masuk in the header and a login page that says what is stored', async ({ page }) => {
  await skipUnlessConfigured(page);
  await page.goto('/');

  await page.getByRole('banner').getByRole('link', { name: 'Masuk', exact: true }).click();

  await expect(page).toHaveURL('/masuk');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Masuk');
  await expect(page.getByRole('link', { name: 'Masuk dengan Google' })).toHaveAttribute('href', '/auth/google');
  await expect(page.getByRole('heading', { name: 'Yang disimpan saat masuk' })).toBeVisible();
});

test('/auth/google starts Google login through Supabase with PKCE', async ({ page, request }) => {
  await skipUnlessConfigured(page);

  const response = await request.get('/auth/google', { maxRedirects: 0 });

  expect(response.status()).toBe(303);
  const location = new URL(response.headers()['location'] ?? '');
  expect(location.hostname).toMatch(/\.supabase\.co$/);
  expect(location.pathname).toBe('/auth/v1/authorize');
  expect(location.searchParams.get('provider')).toBe('google');
  expect(new URL(location.searchParams.get('redirect_to') ?? '').pathname).toBe('/auth/callback');
  expect(location.searchParams.get('code_challenge_method')).toBe('s256');
  expect(location.searchParams.get('code_challenge')).toBeTruthy();
  // The only cookie at this point holds the PKCE verifier; the session cookie comes after the callback.
  const cookies = response
    .headersArray()
    .filter(({ name }) => name.toLowerCase() === 'set-cookie')
    .map(({ value }) => value.split('=')[0] ?? '');
  expect(cookies.length).toBeGreaterThan(0);
  for (const name of cookies) expect(name).toMatch(/^sb-.+-code-verifier$/);
});

test('a callback without a code returns to the login page, which explains what happened', async ({ page, request }) => {
  await skipUnlessConfigured(page);

  const response = await request.get('/auth/callback', { maxRedirects: 0 });

  expect(response.status()).toBe(303);
  const location = new URL(response.headers()['location'] ?? '');
  // Only the path is checked: the origin is NEXT_PUBLIC_SITE_URL, which need not be this test server.
  expect(`${location.pathname}${location.search}`).toBe('/masuk?galat=batal');
  await page.goto('/masuk?galat=batal');
  // Scoped to main: Next.js adds its own route announcer with role alert.
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Masuk dibatalkan atau ditolak oleh Google. Kamu bisa mencoba lagi.',
  );
});

test('a damaged session cookie still serves the page, as a guest', async ({ page, context, baseURL }) => {
  await skipUnlessConfigured(page);
  await context.addCookies([{ name: 'sb-test-auth-token', value: 'not-a-session', url: baseURL ?? '' }]);

  const response = await page.goto('/belajar');

  expect(response?.status()).toBe(200);
  await expect(page.getByRole('banner').getByRole('link', { name: 'Masuk', exact: true })).toBeVisible();
});

test('the account page asks a guest to sign in and offers no account actions', async ({ page }) => {
  await skipUnlessConfigured(page);
  await page.goto('/akun');
  await expect(page.getByText('Halaman ini untuk akun yang sudah masuk.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Masuk dengan Google' })).toHaveAttribute('href', '/masuk');
  await expect(page.getByRole('button', { name: 'Hapus akun' })).toHaveCount(0);
});
