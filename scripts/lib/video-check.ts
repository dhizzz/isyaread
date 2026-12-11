import { setTimeout as delay } from 'node:timers/promises';
import type { Sign } from '../../content/schema/index.ts';

export type VideoProblem = 'missing' | 'blocked' | 'rejected';

export type VideoCheckResult =
  | { videoId: string; status: 'ok'; title: string; channel: string }
  | { videoId: string; status: VideoProblem | 'unchecked'; detail: string };

export type FetchLike = (url: string, init: { signal: AbortSignal }) => Promise<Pick<Response, 'status' | 'json'>>;

export type CheckOptions = {
  fetch: FetchLike;
  timeoutMs: number;
  /** Total attempts, including the first one. */
  attempts: number;
  retryDelayMs: number;
};

type Classified = { kind: 'ok' } | { kind: VideoProblem | 'transient'; detail: string };

export function oembedUrl(videoId: string): string {
  const url = new URL('https://www.youtube.com/oembed');
  url.searchParams.set('url', `https://www.youtube.com/watch?v=${videoId}`);
  url.searchParams.set('format', 'json');
  return url.toString();
}

export function classifyHttpStatus(status: number): Classified {
  if (status === 200) return { kind: 'ok' };
  // Observed on 2026-12-04: nonexistent IDs answer 400 (zzzzzzzzzz9, bad) or 404 (fixtureVid0), both stable.
  if (status === 400 || status === 404) return { kind: 'missing', detail: `HTTP ${status}: video tidak ditemukan atau ID tidak valid` };
  // Not observed yet. By HTTP semantics this is a private video or one whose owner disabled embedding.
  if (status === 401 || status === 403) return { kind: 'blocked', detail: `HTTP ${status}: video privat atau tidak boleh ditanam` };
  if (status === 429 || status >= 500) return { kind: 'transient', detail: `HTTP ${status}` };
  return { kind: 'rejected', detail: `HTTP ${status}: permintaan ditolak` };
}

export async function checkVideo(videoId: string, options: CheckOptions): Promise<VideoCheckResult> {
  let lastFailure = '';
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    if (attempt > 1) await delay(options.retryDelayMs * (attempt - 1));
    try {
      const response = await options.fetch(oembedUrl(videoId), { signal: AbortSignal.timeout(options.timeoutMs) });
      const classified = classifyHttpStatus(response.status);
      if (classified.kind === 'ok') {
        // A captive portal or proxy can answer 200 with its own page, so OK needs a real oEmbed body.
        const oembed = parseOembed(await response.json().catch(() => null));
        if (oembed !== null) return { videoId, status: 'ok', ...oembed };
        lastFailure = 'HTTP 200 tanpa data oEmbed';
        continue;
      }
      if (classified.kind !== 'transient') return { videoId, status: classified.kind, detail: classified.detail };
      lastFailure = classified.detail;
    } catch (error) {
      lastFailure = describeFetchError(error);
    }
  }
  // A network failure says nothing about the video itself, so it is never reported as missing.
  return { videoId, status: 'unchecked', detail: `${lastFailure} setelah ${options.attempts} percobaan` };
}

export async function checkVideos(
  videoIds: readonly string[],
  options: CheckOptions & { concurrency: number },
): Promise<VideoCheckResult[]> {
  const results: VideoCheckResult[] = [];
  let next = 0;
  const worker = async (): Promise<void> => {
    for (let index = next++; index < videoIds.length; index = next++) {
      const videoId = videoIds[index];
      if (videoId !== undefined) results[index] = await checkVideo(videoId, options);
    }
  };
  await Promise.all(Array.from({ length: Math.min(options.concurrency, videoIds.length) }, worker));
  return results;
}

export function exitCodeFor(results: readonly VideoCheckResult[]): 0 | 1 | 2 {
  if (results.some(({ status }) => status === 'missing' || status === 'blocked' || status === 'rejected')) return 1;
  if (results.some(({ status }) => status === 'unchecked')) return 2;
  return 0;
}

export function collectVideoUsage(signs: readonly Pick<Sign, 'slug' | 'video'>[]): Map<string, string[]> {
  const usage = new Map<string, string[]>();
  for (const { slug, video } of signs) {
    if (video.youtubeId === null) continue;
    usage.set(video.youtubeId, [...(usage.get(video.youtubeId) ?? []), slug]);
  }
  return usage;
}

function parseOembed(data: unknown): { title: string; channel: string } | null {
  if (typeof data !== 'object' || data === null) return null;
  if (!('title' in data) || typeof data.title !== 'string') return null;
  if (!('author_name' in data) || typeof data.author_name !== 'string') return null;
  return { title: data.title, channel: data.author_name };
}

function describeFetchError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'TimeoutError') return 'batas waktu habis';
  if (!(error instanceof Error)) return 'galat jaringan';
  // Node's fetch only says "fetch failed"; the cause carries the useful part, such as ENOTFOUND.
  const cause = error.cause instanceof Error ? ` (${error.cause.message})` : '';
  return `galat jaringan: ${error.message}${cause}`;
}
