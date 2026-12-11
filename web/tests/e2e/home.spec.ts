import { expect, test } from '@playwright/test';

test('home page loads in Indonesian', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await expect(page.getByRole('heading', { level: 1, name: 'isyaread' })).toBeVisible();
});
