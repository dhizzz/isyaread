import type { Sign } from '@isyaread/content';
import {
  CLIP_START_TOLERANCE_SEC,
  PLAYBACK_SPEEDS,
  UNAVAILABLE_ERROR_CODES,
  YOUTUBE_EMBED_HOST,
} from '@/features/learn/player/config';

/** One sign's cut of a YouTube video. */
export type Clip = {
  youtubeId: string;
  startSec: number;
  endSec: number;
};

/** A sign without a video or without both cut times cannot be played as a clip. */
export function clipOf(video: Sign['video']): Clip | null {
  const { youtubeId, startSec, endSec } = video;
  if (youtubeId === null || startSec === null || endSec === null) return null;
  return { youtubeId, startSec, endSec };
}

export type ClipStep = 'continue' | 'restart' | 'stop';

/** What to do at a playing position: keep going, jump back to the start, or stop at the cut. */
export function clipStep(currentSec: number, clip: Clip, autoRepeat: boolean): ClipStep {
  if (currentSec < clip.endSec) return 'continue';
  return autoRepeat ? 'restart' : 'stop';
}

/** Pressing play outside the clip starts it over; inside the clip it resumes where it paused. */
export function shouldSeekBeforePlay(currentSec: number, clip: Clip): boolean {
  return currentSec >= clip.endSec || currentSec < clip.startSec - CLIP_START_TOLERANCE_SEC;
}

/**
 * Embed URL for an iframe that the IFrame API attaches to. The API reference documents this route (enablejsapi and
 * origin on the iframe src) but no option for another host, so the iframe is built here to use youtube-nocookie.com.
 * `start` makes the first buffer begin near the clip; the exact cut is reached with seekTo once the player is ready.
 */
export function embedUrl(clip: Clip, pageOrigin: string): string {
  const params = new URLSearchParams({
    enablejsapi: '1',
    origin: pageOrigin,
    controls: '0',
    disablekb: '1',
    playsinline: '1',
    rel: '0',
    fs: '0',
    iv_load_policy: '3',
    hl: 'id',
  });
  const start = Math.floor(clip.startSec);
  if (start > 0) params.set('start', String(start));
  return `${YOUTUBE_EMBED_HOST}/embed/${clip.youtubeId}?${params.toString()}`;
}

/** Link for watching the clip on YouTube itself, starting at the whole second before the cut. */
export function watchUrl(clip: Clip): string {
  const params = new URLSearchParams({ v: clip.youtubeId });
  const start = Math.floor(clip.startSec);
  if (start > 0) params.set('t', `${start}s`);
  return `https://www.youtube.com/watch?${params.toString()}`;
}

export type PlayerErrorKind = 'unavailable' | 'error';

/** Removed, private, and embed-blocked videos will not play after a retry; every other code might. */
export function playerErrorKind(code: number): PlayerErrorKind {
  return UNAVAILABLE_ERROR_CODES.includes(code) ? 'unavailable' : 'error';
}

/** The offered speeds this video supports. The API reference says the list always holds at least 1. */
export function supportedSpeeds(available: readonly number[]): number[] {
  return PLAYBACK_SPEEDS.filter((speed) => available.includes(speed));
}

/** "0,5x", with the Indonesian decimal comma. */
export function formatSpeed(speed: number): string {
  return `${String(speed).replace('.', ',')}x`;
}
