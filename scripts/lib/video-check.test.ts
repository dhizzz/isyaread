import { describe, expect, it, vi } from 'vitest';
import {
  checkVideo,
  checkVideos,
  classifyHttpStatus,
  collectVideoUsage,
  exitCodeFor,
  oembedUrl,
  type FetchLike,
  type VideoCheckResult,
} from './video-check.ts';

const FAST = { timeoutMs: 50, attempts: 3, retryDelayMs: 0 };
const VIDEO_ID = 'abcdefghijk';
const OEMBED = { title: 'Judul', author_name: 'Kanal' };

function respond(status: number, body: unknown = OEMBED): Awaited<ReturnType<FetchLike>> {
  return { status, json: async () => body };
}

describe('classifyHttpStatus', () => {
  it.each([
    [200, 'ok'],
    [400, 'missing'],
    [404, 'missing'],
    [401, 'blocked'],
    [403, 'blocked'],
    [429, 'transient'],
    [503, 'transient'],
    [410, 'rejected'],
  ])('maps HTTP %i to %s', (status, kind) => {
    expect(classifyHttpStatus(status).kind).toBe(kind);
  });
});

describe('checkVideo', () => {
  it('returns the title and channel of an embeddable video', async () => {
    const fetch = vi.fn<FetchLike>(async () => respond(200));
    await expect(checkVideo(VIDEO_ID, { fetch, ...FAST })).resolves.toEqual({
      videoId: VIDEO_ID,
      status: 'ok',
      title: 'Judul',
      channel: 'Kanal',
    });
    expect(fetch).toHaveBeenCalledWith(oembedUrl(VIDEO_ID), expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it('builds the oEmbed URL with the video ID encoded', () => {
    expect(oembedUrl(VIDEO_ID)).toBe(
      'https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Dabcdefghijk&format=json',
    );
  });

  it('does not retry a definitive answer', async () => {
    const fetch = vi.fn<FetchLike>(async () => respond(400));
    await expect(checkVideo(VIDEO_ID, { fetch, ...FAST })).resolves.toMatchObject({ status: 'missing' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('retries transient failures', async () => {
    const fetch = vi.fn<FetchLike>().mockResolvedValueOnce(respond(503)).mockResolvedValueOnce(respond(200));
    await expect(checkVideo(VIDEO_ID, { fetch, ...FAST })).resolves.toMatchObject({ status: 'ok' });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('reports unchecked, never missing, when the network keeps failing', async () => {
    const fetch = vi.fn<FetchLike>(async () => {
      throw new TypeError('fetch failed', { cause: new Error('getaddrinfo ENOTFOUND www.youtube.com') });
    });
    await expect(checkVideo(VIDEO_ID, { fetch, ...FAST })).resolves.toEqual({
      videoId: VIDEO_ID,
      status: 'unchecked',
      detail: 'galat jaringan: fetch failed (getaddrinfo ENOTFOUND www.youtube.com) setelah 3 percobaan',
    });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('does not trust a 200 answer without oEmbed data', async () => {
    const fetch = vi.fn<FetchLike>(async () => ({
      status: 200,
      json: async () => {
        throw new SyntaxError('Unexpected token <');
      },
    }));
    await expect(checkVideo(VIDEO_ID, { fetch, ...FAST })).resolves.toEqual({
      videoId: VIDEO_ID,
      status: 'unchecked',
      detail: 'HTTP 200 tanpa data oEmbed setelah 3 percobaan',
    });
  });

  it('gives up on a hanging request after the timeout', async () => {
    const hanging: FetchLike = (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason));
      });
    await expect(checkVideo(VIDEO_ID, { fetch: hanging, ...FAST, attempts: 1 })).resolves.toEqual({
      videoId: VIDEO_ID,
      status: 'unchecked',
      detail: 'batas waktu habis setelah 1 percobaan',
    });
  });
});

describe('checkVideos', () => {
  it('keeps results in input order while checking in parallel', async () => {
    const fetch: FetchLike = async (url) => respond(url.includes('bbbbbbbbbbb') ? 400 : 200);
    const results = await checkVideos(['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc'], { fetch, ...FAST, concurrency: 2 });
    expect(results.map(({ videoId, status }) => [videoId, status])).toEqual([
      ['aaaaaaaaaaa', 'ok'],
      ['bbbbbbbbbbb', 'missing'],
      ['ccccccccccc', 'ok'],
    ]);
  });
});

describe('exitCodeFor', () => {
  const ok: VideoCheckResult = { videoId: 'a', status: 'ok', title: 't', channel: 'c' };
  const unchecked: VideoCheckResult = { videoId: 'b', status: 'unchecked', detail: 'd' };
  const missing: VideoCheckResult = { videoId: 'c', status: 'missing', detail: 'd' };

  it('separates broken videos (1) from videos that could not be checked (2)', () => {
    expect(exitCodeFor([ok])).toBe(0);
    expect(exitCodeFor([ok, unchecked])).toBe(2);
    expect(exitCodeFor([unchecked, missing])).toBe(1);
  });
});

describe('collectVideoUsage', () => {
  it('groups signs by video and skips signs without one', () => {
    const video = (youtubeId: string | null) => ({ youtubeId, startSec: null, endSec: null });
    const usage = collectVideoUsage([
      { slug: 'sign-a', video: video('aaaaaaaaaaa') },
      { slug: 'sign-b', video: video(null) },
      { slug: 'sign-c', video: video('aaaaaaaaaaa') },
    ]);
    expect([...usage]).toEqual([['aaaaaaaaaaa', ['sign-a', 'sign-c']]]);
  });
});
