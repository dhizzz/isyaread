import { expect, test } from '@playwright/test';

// A browser without WebGL, such as one with hardware acceleration switched off. Launch options need their own file.
test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-gl=disabled'] },
});

test('a browser without WebGL is told so, without downloading the detector', async ({ page }) => {
  const downloads: string[] = [];
  page.context().on('request', (request) => {
    if (request.url().includes('/mediapipe/')) downloads.push(request.url());
  });
  await page.goto('/latihan');
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();

  await expect(page.getByRole('region', { name: 'Kamera' }).getByRole('alert')).toContainText('Browser ini tidak bisa menjalankan pembaca tangan.');
  expect(downloads).toEqual([]);
});
