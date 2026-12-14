import { expect, test } from '@playwright/test';

// The lab is a development tool. Its behaviour is covered by tests/unit/camera-lab.test.tsx, since these tests run
// against the production build.
test('the camera lab does not exist in production', async ({ page }) => {
  const response = await page.goto('/lab/kamera');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('region', { name: 'Kamera' })).toHaveCount(0);
});
