import { describe, expect, it } from 'vitest';
import {
  clipOf,
  clipStep,
  embedUrl,
  formatSpeed,
  playerErrorKind,
  shouldSeekBeforePlay,
  supportedSpeeds,
  watchUrl,
  type Clip,
} from '@/features/learn/player/clip';

const CLIP: Clip = { youtubeId: 'vid00000001', startSec: 5.5, endSec: 11.5 };

describe('clipOf', () => {
  it('builds a clip from a video with both cut times', () => {
    expect(clipOf({ youtubeId: 'vid00000001', startSec: 5.5, endSec: 11.5 })).toEqual(CLIP);
  });

  it.each([
    ['no video', { youtubeId: null, startSec: 5.5, endSec: 11.5 }],
    ['no start', { youtubeId: 'vid00000001', startSec: null, endSec: 11.5 }],
    ['no end', { youtubeId: 'vid00000001', startSec: 5.5, endSec: null }],
  ])('returns null with %s', (_case, video) => {
    expect(clipOf(video)).toBeNull();
  });
});

describe('clipStep', () => {
  it('keeps playing before the end', () => {
    expect(clipStep(5.5, CLIP, true)).toBe('continue');
    expect(clipStep(11.49, CLIP, false)).toBe('continue');
  });

  it('restarts at the end when auto repeat is on', () => {
    expect(clipStep(11.5, CLIP, true)).toBe('restart');
    expect(clipStep(40, CLIP, true)).toBe('restart');
  });

  it('stops at the end when auto repeat is off', () => {
    expect(clipStep(11.5, CLIP, false)).toBe('stop');
  });
});

describe('shouldSeekBeforePlay', () => {
  it('resumes inside the clip, including a keyframe landing just before the start', () => {
    expect(shouldSeekBeforePlay(8, CLIP)).toBe(false);
    expect(shouldSeekBeforePlay(5.0, CLIP)).toBe(false);
  });

  it('starts over at or after the end, or well before the start', () => {
    expect(shouldSeekBeforePlay(11.5, CLIP)).toBe(true);
    expect(shouldSeekBeforePlay(4.9, CLIP)).toBe(true);
    expect(shouldSeekBeforePlay(0, CLIP)).toBe(true);
  });
});

describe('embedUrl', () => {
  it('points at youtube-nocookie with the API enabled and YouTube controls off', () => {
    const url = new URL(embedUrl(CLIP, 'http://localhost:3000'));
    expect(url.origin).toBe('https://www.youtube-nocookie.com');
    expect(url.pathname).toBe('/embed/vid00000001');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      enablejsapi: '1',
      origin: 'http://localhost:3000',
      controls: '0',
      disablekb: '1',
      playsinline: '1',
      rel: '0',
      fs: '0',
      iv_load_policy: '3',
      hl: 'id',
      start: '5',
    });
  });

  it('leaves out start for a clip in the first second', () => {
    const url = new URL(embedUrl({ ...CLIP, startSec: 0.5 }, 'http://localhost:3000'));
    expect(url.searchParams.has('start')).toBe(false);
  });
});

describe('watchUrl', () => {
  it('opens YouTube at the whole second before the cut', () => {
    expect(watchUrl(CLIP)).toBe('https://www.youtube.com/watch?v=vid00000001&t=5s');
  });

  it('leaves out the time for a clip in the first second', () => {
    expect(watchUrl({ ...CLIP, startSec: 0 })).toBe('https://www.youtube.com/watch?v=vid00000001');
  });
});

describe('playerErrorKind', () => {
  it.each([100, 101, 150])('treats %i as a video that will not play here', (code) => {
    expect(playerErrorKind(code)).toBe('unavailable');
  });

  it.each([2, 5, 153, 999])('treats %i as an error worth retrying', (code) => {
    expect(playerErrorKind(code)).toBe('error');
  });
});

describe('supportedSpeeds', () => {
  it('keeps the offered speeds the video supports, slowest first', () => {
    expect(supportedSpeeds([0.25, 0.5, 0.75, 1, 1.5, 2])).toEqual([0.5, 0.75, 1]);
    expect(supportedSpeeds([1])).toEqual([1]);
  });
});

describe('formatSpeed', () => {
  it('uses the Indonesian decimal comma', () => {
    expect(formatSpeed(0.5)).toBe('0,5x');
    expect(formatSpeed(0.75)).toBe('0,75x');
    expect(formatSpeed(1)).toBe('1x');
  });
});
