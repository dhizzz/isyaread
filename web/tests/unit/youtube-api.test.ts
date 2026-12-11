import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { YouTubeApi } from '@/features/learn/player/youtube-api';

const API_SRC = 'https://www.youtube.com/iframe_api';
const fakeApi = { Player: vi.fn(), PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } };

// The loader keeps one pending promise per page, so every test imports a fresh copy of the module.
async function freshLoader() {
  vi.resetModules();
  return (await import('@/features/learn/player/youtube-api')).loadYouTubeApi;
}

function apiScripts() {
  return [...document.querySelectorAll('script')].filter((script) => script.src === API_SRC);
}

function announceReady() {
  window.YT = fakeApi as unknown as YouTubeApi;
  window.onYouTubeIframeAPIReady?.();
}

describe('loadYouTubeApi', () => {
  beforeEach(() => {
    delete window.YT;
    delete window.onYouTubeIframeAPIReady;
  });

  afterEach(() => {
    vi.useRealTimers();
    for (const script of apiScripts()) script.remove();
  });

  it('adds the documented script once and resolves when YouTube reports ready', async () => {
    const loadYouTubeApi = await freshLoader();

    const first = loadYouTubeApi();
    const second = loadYouTubeApi();
    expect(second).toBe(first);
    expect(apiScripts()).toHaveLength(1);

    announceReady();
    await expect(first).resolves.toBe(fakeApi);
  });

  it('keeps a ready handler the page already had', async () => {
    const loadYouTubeApi = await freshLoader();
    const earlier = vi.fn();
    window.onYouTubeIframeAPIReady = earlier;

    const loading = loadYouTubeApi();
    announceReady();

    await expect(loading).resolves.toBe(fakeApi);
    expect(earlier).toHaveBeenCalledOnce();
  });

  it('resolves at once when the API is already on the page', async () => {
    const loadYouTubeApi = await freshLoader();
    window.YT = fakeApi as unknown as YouTubeApi;

    await expect(loadYouTubeApi()).resolves.toBe(fakeApi);
    expect(apiScripts()).toHaveLength(0);
  });

  it('rejects when the script fails, and a later call tries again', async () => {
    const loadYouTubeApi = await freshLoader();
    const earlier = vi.fn();
    window.onYouTubeIframeAPIReady = earlier;

    const failing = loadYouTubeApi();
    apiScripts()[0]?.dispatchEvent(new Event('error'));

    await expect(failing).rejects.toThrow('script failed to load');
    expect(apiScripts()).toHaveLength(0);
    expect(window.onYouTubeIframeAPIReady).toBe(earlier);

    const retry = loadYouTubeApi();
    expect(retry).not.toBe(failing);
    expect(apiScripts()).toHaveLength(1);
    announceReady();
    await expect(retry).resolves.toBe(fakeApi);
  });

  it('rejects when YouTube never reports ready', async () => {
    vi.useFakeTimers();
    const loadYouTubeApi = await freshLoader();

    const loading = loadYouTubeApi(1000);
    const outcome = expect(loading).rejects.toThrow('did not load in time');
    await vi.advanceTimersByTimeAsync(1000);

    await outcome;
    expect(apiScripts()).toHaveLength(0);
  });

  it('rejects when the ready signal comes without a player', async () => {
    const loadYouTubeApi = await freshLoader();

    const loading = loadYouTubeApi();
    window.onYouTubeIframeAPIReady?.();

    await expect(loading).rejects.toThrow('without YT.Player');
  });
});
