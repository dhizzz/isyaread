import type { Page } from '@playwright/test';

export const API_URL = 'https://www.youtube.com/iframe_api';
export const EMBED_HOST = 'www.youtube-nocookie.com';

// Stands in for the IFrame Player API so the run needs no network and every player call can be checked.
// The video never advances on its own; setVideoTime moves it. Each call is recorded in window.__ytCalls.
const FAKE_API = `(() => {
  const calls = (window.__ytCalls = []);
  const players = (window.__ytPlayers = []);
  class Player {
    constructor(element, options) {
      this.element = element;
      this.events = options.events;
      this.time = 0;
      this.rate = 1;
      calls.push(['new']);
      players.push(this);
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

/** Serves the fake API and an empty embed page, blocks every other outside host, and records outside requests. */
export async function fakeYouTube(page: Page): Promise<string[]> {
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

export async function takeCalls(page: Page): Promise<Call[]> {
  return page.evaluate(() => {
    const calls = (window as unknown as { __ytCalls: Call[] }).__ytCalls;
    return calls.splice(0, calls.length);
  });
}

/** Moves every fake player to a position, as if the video had played up to it. */
export async function setVideoTime(page: Page, seconds: number): Promise<void> {
  await page.evaluate((value) => {
    for (const player of (window as unknown as { __ytPlayers: { time: number }[] }).__ytPlayers) player.time = value;
  }, seconds);
}
