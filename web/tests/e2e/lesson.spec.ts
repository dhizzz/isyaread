import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { firstPublishedLesson, modulesOnDisk } from './content-on-disk';

const API_URL = 'https://www.youtube.com/iframe_api';
const EMBED_HOST = 'www.youtube-nocookie.com';

// Stands in for the IFrame Player API so the run needs no network and every player call can be checked.
// The video never advances; each call is recorded in window.__ytCalls.
const FAKE_API = `(() => {
  const calls = (window.__ytCalls = []);
  class Player {
    constructor(element, options) {
      this.element = element;
      this.events = options.events;
      this.time = 0;
      this.rate = 1;
      calls.push(['new']);
      setTimeout(() => this.events.onReady && this.events.onReady({ target: this }), 0);
    }
    playVideo() { calls.push(['playVideo']); this.events.onStateChange && this.events.onStateChange({ target: this, data: 1 }); }
    pauseVideo() { calls.push(['pauseVideo']); this.events.onStateChange && this.events.onStateChange({ target: this, data: 2 }); }
    seekTo(seconds) { calls.push(['seekTo', seconds]); this.time = seconds; }
    getCurrentTime() { return this.time; }
    getPlaybackRate() { return this.rate; }
    setPlaybackRate(rate) {
      calls.push(['setPlaybackRate', rate]);
      this.rate = rate;
      setTimeout(() => this.events.onPlaybackRateChange && this.events.onPlaybackRateChange({ target: this, data: rate }), 0);
    }
    getAvailablePlaybackRates() { return [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2]; }
    mute() { calls.push(['mute']); }
    unMute() { calls.push(['unMute']); }
    destroy() { calls.push(['destroy']); this.element.remove(); }
  }
  window.YT = { Player, PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } };
  if (window.onYouTubeIframeAPIReady) window.onYouTubeIframeAPIReady();
})();`;

type Call = [string, ...unknown[]];

// An independent copy of the labels, so a renamed label in the app shows up here.
const REVIEW_LABEL: Record<string, string> = {
  unreviewed: 'Belum ditinjau',
  self_checked: 'Dicek sendiri',
  community_reviewed: 'Ditinjau komunitas',
  rejected: 'Ditolak',
};

/** Serves the fake API and an empty embed page, blocks every other outside host, and records outside requests. */
async function fakeYouTube(page: Page): Promise<string[]> {
  const outside: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).hostname !== '127.0.0.1') outside.push(request.url());
  });
  await page.route(API_URL, (route) => route.fulfill({ contentType: 'text/javascript', body: FAKE_API }));
  await page.route(
    (url) => url.hostname === EMBED_HOST,
    (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>embed</title>' }),
  );
  await page.route(
    (url) => url.hostname !== '127.0.0.1' && url.href !== API_URL && url.hostname !== EMBED_HOST,
    (route) => route.abort(),
  );
  return outside;
}

async function takeCalls(page: Page): Promise<Call[]> {
  return page.evaluate(() => {
    const calls = (window as unknown as { __ytCalls: Call[] }).__ytCalls;
    return calls.splice(0, calls.length);
  });
}

const lesson = firstPublishedLesson('bisindo');

test.describe('lesson page', () => {
  test.skip(!lesson || lesson.signs.length < 2, 'needs a published BISINDO lesson with two or more signs');
  const first = lesson?.signs[0];
  const second = lesson?.signs[1];
  if (!lesson || !first || !second) return;

  test('opens from the module list and shows the first sign with its info card', async ({ page }) => {
    await fakeYouTube(page);
    await page.goto('/belajar/bisindo');
    await page.getByRole('link', { name: lesson.title, exact: true }).click();

    await expect(page).toHaveURL(lesson.path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
    await expect(page.locator('#isyarat-sekarang')).toHaveText(first.gloss);
    await expect(page.getByText(`Isyarat 1 dari ${lesson.signs.length}: ${first.gloss}`)).toBeVisible();
    await expect(page.getByText(first.region ?? 'daerah tidak diketahui', { exact: true })).toBeVisible();
    if (first.source.url && first.source.title) {
      await expect(page.getByRole('link', { name: first.source.title })).toHaveAttribute('href', first.source.url);
    }
    const reviewLabel = REVIEW_LABEL[first.review.status] ?? `a label for ${first.review.status}`;
    await expect(page.getByText(reviewLabel, { exact: true })).toBeVisible();
    const note = page.getByText('Isyarat ini belum ditinjau orang Tuli atau pengajar.');
    await expect(note).toHaveCount(first.review.status === 'unreviewed' ? 1 : 0);
  });

  test('loads nothing from YouTube until play, then plays, steps, replays, and changes speed by keyboard', async ({
    page,
  }) => {
    const outside = await fakeYouTube(page);
    await page.goto(lesson.path);
    await page.waitForLoadState('networkidle');
    expect(outside).toEqual([]);

    await page.getByRole('button', { name: `Putar video isyarat ${first.gloss}` }).click();
    await expect(page.getByRole('button', { name: 'Jeda' })).toBeVisible();
    // The embed page and the API script are the only outside requests, and only after the press.
    expect(outside).toContain(API_URL);
    expect(outside.filter((url) => url !== API_URL && new URL(url).hostname !== EMBED_HOST)).toEqual([]);
    expect(await takeCalls(page)).toEqual(
      expect.arrayContaining([['mute'], ['seekTo', first.video.startSec], ['playVideo']]),
    );

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#isyarat-sekarang')).toHaveText(second.gloss);
    await expect(page.getByText(`Isyarat 2 dari ${lesson.signs.length}: ${second.gloss}`)).toBeVisible();
    if (second.video.youtubeId === first.video.youtubeId) {
      expect(await takeCalls(page)).toEqual([['seekTo', second.video.startSec], ['playVideo']]);
    }

    await takeCalls(page);
    await page.keyboard.press('r');
    expect(await takeCalls(page)).toEqual([['seekTo', second.video.startSec], ['playVideo']]);

    await page.keyboard.press('2');
    await expect(page.getByRole('button', { name: '0,75x' })).toHaveAttribute('aria-pressed', 'true');
    expect(await takeCalls(page)).toEqual([['setPlaybackRate', 0.75]]);

    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#isyarat-sekarang')).toHaveText(first.gloss);
  });

  test('the switch turns R, 1, 2, and 3 off, keeps the arrows, and survives a reload', async ({ page }) => {
    await fakeYouTube(page);
    await page.goto(lesson.path);
    const toggle = page.getByRole('checkbox', { name: 'Pintasan R, 1, 2, dan 3 aktif' });
    await expect(toggle).toBeChecked();

    await toggle.uncheck();
    await page.reload();
    await expect(toggle).not.toBeChecked();
    await page.getByRole('button', { name: `Putar video isyarat ${first.gloss}` }).click();
    await expect(page.getByRole('button', { name: 'Jeda' })).toBeVisible();
    await takeCalls(page);

    await page.keyboard.press('r');
    await page.keyboard.press('2');
    expect(await takeCalls(page)).toEqual([]);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#isyarat-sekarang')).toHaveText(second.gloss);
  });

  test('Sudah paham marks every sign, survives a reload, and shows on the module list', async ({ page }) => {
    await fakeYouTube(page);
    await page.goto(lesson.path);
    const list = page.getByRole('complementary', { name: 'Isyarat di pelajaran ini' });
    const understood = page.getByRole('button', { name: 'Sudah paham', exact: true });
    const total = lesson.signs.length;

    for (const sign of lesson.signs) {
      await list.getByRole('button', { name: sign.gloss, exact: true }).click();
      await understood.click();
      await expect(understood).toHaveAttribute('aria-pressed', 'true');
    }
    await expect(list.getByText(`${total} dari ${total} sudah paham`)).toBeVisible();
    await expect(page.getByRole('status')).toContainText('Semua isyarat di pelajaran ini sudah ditandai paham.');

    await page.reload();
    await expect(understood).toHaveAttribute('aria-pressed', 'true');
    await expect(list.getByText(`${total} dari ${total} sudah paham`)).toBeVisible();
    await expect(list.getByRole('button', { name: `${first.gloss}, sudah paham` })).toBeVisible();

    await page.goto('/belajar/bisindo');
    const card = page.getByRole('listitem').filter({ has: page.getByRole('link', { name: lesson.title, exact: true }) });
    await expect(card.getByText('Sedang dipelajari')).toBeVisible();
    await expect(card.getByText(`${total} isyarat · semua sudah paham`)).toBeVisible();
  });

  test('a letter in a spelled word opens its sign', async ({ page }) => {
    test.skip(lesson.words.length === 0, 'the lesson has no spelled words');
    await fakeYouTube(page);
    await page.goto(lesson.path);
    const word = lesson.words[0] ?? '';
    const last = word.at(-1) ?? '';

    await page.getByRole('group', { name: `Kata ${word}` }).getByRole('button').last().click();

    await expect(page.locator('#isyarat-sekarang')).toHaveText(last);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`${scheme}: the playing lesson has no serious or critical axe violations`, async ({ page }) => {
      await fakeYouTube(page);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(lesson.path);
      await page.getByRole('button', { name: `Putar video isyarat ${first.gloss}` }).click();
      await expect(page.getByRole('button', { name: 'Jeda' })).toBeVisible();

      // The embed is a stand-in page here; YouTube's own markup is not this site's to fix.
      const results = await new AxeBuilder({ page }).exclude('iframe').analyze();
      const blocking = results.violations
        .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
        .map((violation) => `${violation.id}: ${violation.help}`);
      expect(blocking).toEqual([]);
    });
  }
});

test('an unpublished lesson has no page', async ({ page }) => {
  const unpublished = modulesOnDisk('bisindo')
    .flatMap((entry) => entry.lessons)
    .find((candidate) => !candidate.published);
  test.skip(!unpublished, 'every BISINDO lesson is published');

  await page.goto(`/belajar/bisindo/${unpublished?.slug}`);

  await expect(page.getByRole('heading', { level: 1, name: 'Halaman tidak ditemukan' })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
});

test('a lesson under the wrong system has no page', async ({ page }) => {
  test.skip(!lesson, 'needs a published BISINDO lesson');

  await page.goto(`/belajar/sibi/${lesson?.slug}`);

  await expect(page.getByRole('heading', { level: 1, name: 'Halaman tidak ditemukan' })).toBeVisible();
});
