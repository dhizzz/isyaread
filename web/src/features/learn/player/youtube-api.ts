import { PLAYER_LOAD_TIMEOUT_MS, YOUTUBE_API_SRC } from '@/features/learn/player/config';

// Hand-written types for the part of the IFrame Player API this app calls, following the official reference.
// A full type package would be one more dependency for about a dozen members.

export type YouTubePlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlaybackRate(): number;
  setPlaybackRate(suggestedRate: number): void;
  getAvailablePlaybackRates(): number[];
  mute(): void;
  unMute(): void;
  /** Removes the iframe the player lives in. */
  destroy(): void;
};

export type YouTubePlayerEvent = { target: YouTubePlayer };
export type YouTubePlayerDataEvent = YouTubePlayerEvent & { data: number };

export type YouTubePlayerEvents = {
  onReady?: (event: YouTubePlayerEvent) => void;
  onStateChange?: (event: YouTubePlayerDataEvent) => void;
  onPlaybackRateChange?: (event: YouTubePlayerDataEvent) => void;
  onError?: (event: YouTubePlayerDataEvent) => void;
};

export type YouTubeApi = {
  Player: new (element: HTMLIFrameElement, options: { events: YouTubePlayerEvents }) => YouTubePlayer;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number; CUED: number };
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let pending: Promise<YouTubeApi> | null = null;

/**
 * Loads the IFrame Player API once per page. Called only after the visitor presses play, so no request reaches
 * YouTube before that (brief §18). A failed or timed-out load is forgotten, so a retry fetches the script again.
 */
export function loadYouTubeApi(timeoutMs: number = PLAYER_LOAD_TIMEOUT_MS): Promise<YouTubeApi> {
  if (pending) return pending;

  const loading = new Promise<YouTubeApi>((resolve, reject) => {
    if (window.YT?.Player) {
      resolve(window.YT);
      return;
    }

    const script = document.createElement('script');
    const previousReady = window.onYouTubeIframeAPIReady;
    let settled = false;

    const settle = (outcome: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      outcome();
    };
    const fail = (message: string) =>
      settle(() => {
        window.onYouTubeIframeAPIReady = previousReady;
        script.remove();
        pending = null;
        reject(new Error(message));
      });

    const timer = window.setTimeout(() => fail('YouTube IFrame API did not load in time'), timeoutMs);

    // The reference names this global as the only ready signal. A page may already use it, so it is chained.
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      const api = window.YT;
      if (api?.Player) settle(() => resolve(api));
      else fail('YouTube IFrame API reported ready without YT.Player');
    };
    script.onerror = () => fail('YouTube IFrame API script failed to load');
    script.src = YOUTUBE_API_SRC;
    script.async = true;
    document.head.append(script);
  });

  pending = loading;
  return loading;
}
