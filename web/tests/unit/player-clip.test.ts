import { describe, expect, it } from 'vitest';
import {
  clipOf,
  clipStep,
  embedUrl,
  formatSpeed,
  insideClip,
  playerErrorKind,
  sequenceOf,
  sequenceStep,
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

describe('sequenceStep', () => {
  const B = { youtubeId: 'vid00000001', startSec: 12, endSec: 17.5 };
  const A = { youtubeId: 'vid00000001', startSec: 5.5, endSec: 11.5 };
  const WORD = [B, A];

  it('keeps playing inside the current clip', () => {
    expect(sequenceStep(14, WORD, 0, true)).toEqual({ kind: 'continue' });
  });

  it('moves to the next letter at the end of a clip, even when it sits earlier in the video', () => {
    expect(sequenceStep(17.5, WORD, 0, false)).toEqual({ kind: 'seek', index: 1 });
  });

  it('starts the word over after the last letter with auto repeat, and stops without it', () => {
    expect(sequenceStep(11.5, WORD, 1, true)).toEqual({ kind: 'seek', index: 0 });
    expect(sequenceStep(11.5, WORD, 1, false)).toEqual({ kind: 'stop' });
  });

  it('treats one clip like clipStep', () => {
    expect(sequenceStep(20, [B], 0, true)).toEqual({ kind: 'seek', index: 0 });
    expect(sequenceStep(20, [B], 0, false)).toEqual({ kind: 'stop' });
  });

  it('waits after a seek until the position is inside the new clip', () => {
    expect(insideClip(17.5, A)).toBe(false);
    expect(insideClip(5.2, A)).toBe(true);
    expect(insideClip(11.5, A)).toBe(false);
  });
});

describe('sequenceOf', () => {
  const video = (youtubeId: string | null, startSec: number | null = 1) => ({ youtubeId, startSec, endSec: startSec === null ? null : startSec + 1 });

  it('plays the letters of a word when they all come from one video', () => {
    expect(sequenceOf([video('vid00000001', 3), video('vid00000001', 1)])).toEqual([
      { youtubeId: 'vid00000001', startSec: 3, endSec: 4 },
      { youtubeId: 'vid00000001', startSec: 1, endSec: 2 },
    ]);
  });

  it('refuses letters from different videos or without a cut', () => {
    expect(sequenceOf([video('vid00000001'), video('vid00000002')])).toBeNull();
    expect(sequenceOf([video('vid00000001'), video('vid00000001', null)])).toBeNull();
    expect(sequenceOf([])).toBeNull();
  });
});
