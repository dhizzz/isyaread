import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Chromium's built-in fake camera: a moving test picture without hands. Detection on real hands needs footage of
// people, which this repo does not hold (F4-13 replays recorded landmarks instead).
test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
});

const MODEL = '**/mediapipe/*.task';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const status = (page: Page) => page.getByRole('region', { name: 'Kamera' }).getByRole('status');
const panel = (page: Page) => page.getByRole('region', { name: 'Kamera' }).getByRole('alert');

// Loading the detector takes far longer on CI, which has no graphics card.
const LOADED = { timeout: 60_000 };

/** Keeps every opened track reachable, so a test can see whether the camera is really off. */
async function trackCameras(page: Page) {
  await page.addInitScript(() => {
    const tracks: MediaStreamTrack[] = [];
    (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks = tracks;
    const media = navigator.mediaDevices;
    const open = media.getUserMedia.bind(media);
    media.getUserMedia = async (constraints) => {
      const stream = await open(constraints);
      tracks.push(...stream.getTracks());
      return stream;
    };
  });
}

const trackStates = (page: Page) =>
  page.evaluate(() => (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks.map((track) => `${track.kind} ${track.readyState}`));

/** Makes getUserMedia fail the way browsers report it. `times` failures come first, then the real camera. */
async function failCamera(page: Page, name: string, times = Infinity) {
  await page.addInitScript(
    ([errorName, failures]) => {
      let left = failures === null ? Infinity : failures;
      const media = navigator.mediaDevices;
      const open = media.getUserMedia.bind(media);
      media.getUserMedia = async (constraints) => {
        if (left > 0) {
          left -= 1;
          throw new DOMException('uji', errorName);
        }
        return open(constraints);
      };
    },
    [name, times === Infinity ? null : times] as const,
  );
}

test('the camera goes on after the button only, reads frames, and goes off again', async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  const requests: { url: string; method: string }[] = [];
  page.context().on('request', (request) => requests.push({ url: request.url(), method: request.method() }));
  await trackCameras(page);
  await page.goto('/latihan');
  await expect(status(page)).toHaveText('Kamera mati.');
  expect(await trackStates(page)).toEqual([]);

  await button(page, 'Nyalakan kamera').click();
  await expect(page.getByText('Tangan belum terlihat.')).toBeVisible(LOADED);
  expect(await trackStates(page)).toEqual(['video live']);
  await expect(button(page, 'Matikan kamera')).toBeFocused();
  await page.waitForTimeout(1000);

  // CLAUDE.md rule 1: no picture leaves the browser. Everything is fetched from this site, and nothing is uploaded.
  for (const { url, method } of requests) {
    expect(method, url).toBe('GET');
    if (/^https?:/.test(url)) expect(new URL(url).origin).toBe(baseURL);
  }

  await button(page, 'Matikan kamera').click();
  await expect(status(page)).toHaveText('Kamera mati.');
  expect(await trackStates(page)).toEqual(['video ended']);
});

test('leaving the page turns the camera off, and coming back starts with it off', async ({ page }) => {
  await trackCameras(page);
  await page.goto('/latihan');
  await button(page, 'Nyalakan kamera').click();
  await expect.poll(() => trackStates(page)).toEqual(['video live']);

  await page.getByRole('link', { name: 'Baca penjelasan privasi' }).click();
  await expect(page).toHaveURL('/privasi#kamera');
  expect(await trackStates(page)).toEqual(['video ended']);

  await page.goBack();
  await expect(status(page)).toHaveText('Kamera mati.');
  await expect(button(page, 'Nyalakan kamera')).toBeVisible();
});

for (const [name, title] of [
  ['NotAllowedError', 'Kamera belum diizinkan.'],
  ['NotFoundError', 'Kamera tidak ditemukan.'],
  ['NotReadableError', 'Kamera tidak bisa dibuka, mungkin sedang dipakai aplikasi lain.'],
] as const) {
  test(`${name} is explained, and trying again works`, async ({ page }) => {
    await failCamera(page, name, 1);
    await page.goto('/latihan');
    await button(page, 'Nyalakan kamera').click();
    await expect(panel(page)).toContainText(title);

    await button(page, 'Coba lagi').click();
    await expect(status(page)).toHaveText(/^Kamera menyala\./);
    await expect(panel(page)).toHaveCount(0);
  });
}

test('a camera that cannot meet the size opens without limits, silently', async ({ page }) => {
  await failCamera(page, 'OverconstrainedError', 1);
  await page.goto('/latihan');
  await button(page, 'Nyalakan kamera').click();

  await expect(status(page)).toHaveText(/^Kamera menyala\./);
  await expect(panel(page)).toHaveCount(0);
});

test('a page without camera access says to use HTTPS', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }));
  await page.goto('/latihan');

  await expect(panel(page)).toContainText('Kamera hanya bisa dipakai lewat HTTPS.');
  await expect(button(page, 'Nyalakan kamera')).toHaveCount(0);
});

test('a lost camera can be reconnected', async ({ page }) => {
  await trackCameras(page);
  await page.goto('/latihan');
  await button(page, 'Nyalakan kamera').click();
  await expect(status(page)).toHaveText(/^Kamera menyala\./);

  // Browsers fire this when the camera is unplugged or its permission is withdrawn.
  await page.evaluate(() => (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks[0]!.dispatchEvent(new Event('ended')));
  await expect(panel(page)).toContainText('Kamera terputus.');
  await button(page, 'Sambungkan ulang').click();
  await expect(status(page)).toHaveText(/^Kamera menyala\./);
});

test('a failed download is tried again by itself before it is reported', async ({ page }) => {
  let asked = 0;
  await page.context().route(MODEL, (route) => {
    asked += 1;
    return route.abort();
  });
  await trackCameras(page);
  await page.goto('/latihan');
  await button(page, 'Nyalakan kamera').click();

  await expect(panel(page)).toContainText('Detektor tangan gagal dimuat.', { timeout: 20_000 });
  expect(asked).toBe(3);
  expect(await trackStates(page)).toEqual(['video ended']);
});

test('a model with the wrong checksum never runs', async ({ page }) => {
  await page.context().route(MODEL, (route) => route.fulfill({ body: 'bukan model' }));
  await page.goto('/latihan');
  await button(page, 'Nyalakan kamera').click();

  await expect(panel(page)).toContainText('Berkas detektor tangan tidak cocok', { timeout: 20_000 });
  await expect(button(page, 'Muat ulang halaman')).toBeVisible();
});

test('slow reading is reported while the camera stays on', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    // A camera with 5 frames per second, so no computer can reach 15 readings per second.
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const context = canvas.getContext('2d')!;
      let shade = 0;
      setInterval(() => {
        context.fillStyle = `rgb(${(shade += 10) % 255}, 80, 80)`;
        context.fillRect(0, 0, 640, 480);
      }, 200);
      return canvas.captureStream();
    };
  });
  await page.goto('/latihan');
  await button(page, 'Nyalakan kamera').click();

  await expect(panel(page)).toContainText('Pembacaan tangan berjalan lambat.', { timeout: 80_000 });
  await expect(status(page)).toHaveText('Kamera menyala.');
});

test('the camera files are cached for good', async ({ request }) => {
  for (const path of ['/mediapipe/hand_landmarker-float16-1.task', '/mediapipe/wasm-1.3.0/vision_wasm_internal.wasm', '/mediapipe/wasm-1.3.0/vision_wasm_internal.js']) {
    const response = await request.head(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()['cache-control'], path).toBe('public, max-age=31536000, immutable');
  }
  const missing = await request.get('/mediapipe/wasm-1.3.0/tidak-ada.js');
  expect(missing.headers()['cache-control'] ?? '').not.toContain('immutable');
});

test.describe('narrow screen', () => {
  test.use({ viewport: { width: 800, height: 700 } });

  test('asks for a laptop instead of the camera', async ({ page }) => {
    await page.goto('/latihan');
    await expect(panel(page)).toContainText('Latihan webcam untuk laptop dan komputer.');
    await expect(button(page, 'Nyalakan kamera')).toHaveCount(0);
  });
});

for (const scheme of ['light', 'dark'] as const) {
  test(`${scheme}: an error and a running camera have no serious or critical axe violations`, async ({ page }) => {
    await failCamera(page, 'NotAllowedError', 1);
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/latihan');
    const check = async () => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      return violations.filter(({ impact }) => impact === 'serious' || impact === 'critical').map(({ id, help }) => `${id}: ${help}`);
    };
    await button(page, 'Nyalakan kamera').click();
    await expect(panel(page)).toBeVisible();
    expect(await check()).toEqual([]);

    await button(page, 'Coba lagi').click();
    await expect(status(page)).toHaveText(/^Kamera menyala\./);
    expect(await check()).toEqual([]);
  });
}
