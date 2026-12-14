import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ASSET_RETRY_DELAYS_MS, HAND_MODEL_PATH, HAND_MODEL_SHA256, WASM_PATH } from '@/features/practice/config';
import { loadHandDetector } from '@/features/practice/detector/hand-detector';
import type { DetectorErrorCode, DetectorRequest, DetectorResponse } from '@/features/practice/detector/protocol';
import { recordDetection, startMeter } from '@/features/practice/detector/speed-meter';
import { environmentError } from '@/features/practice/environment';

const WEB = path.join(import.meta.dirname, '..', '..');

/** Each load takes the next answer; `null` never answers. */
function workers(answers: (DetectorResponse | null)[]) {
  const made: { terminate: ReturnType<typeof vi.fn> }[] = [];
  const create = () => {
    const answer = answers[made.length] ?? null;
    const worker = {
      onmessage: null as ((event: MessageEvent) => void) | null,
      onerror: null,
      terminate: vi.fn(),
      postMessage(message: DetectorRequest) {
        if (message.type === 'load' && answer) queueMicrotask(() => worker.onmessage?.({ data: answer } as MessageEvent));
      },
    };
    made.push(worker);
    return worker;
  };
  return { create, made };
}

const failed = (code: DetectorErrorCode): DetectorResponse => ({ type: 'failed', code, reason: 'uji' });

describe('loadHandDetector', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('tries a failed download again with growing waits, then works', async () => {
    const { create, made } = workers([failed('ASSET_FAILED'), failed('ASSET_FAILED'), { type: 'loaded', delegate: 'CPU' }]);
    const loading = loadHandDetector(new AbortController().signal, create);

    await vi.advanceTimersByTimeAsync(ASSET_RETRY_DELAYS_MS[0]! - 1);
    expect(made).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(made).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(ASSET_RETRY_DELAYS_MS[1]!);

    expect((await loading).delegate).toBe('CPU');
    expect(made[0]!.terminate).toHaveBeenCalled();
    expect(made[2]!.terminate).not.toHaveBeenCalled();
  });

  it('gives up with ASSET_FAILED after the last wait', async () => {
    const { create, made } = workers(Array.from({ length: 9 }, () => failed('ASSET_FAILED')));
    const result = expect(loadHandDetector(new AbortController().signal, create)).rejects.toMatchObject({ code: 'ASSET_FAILED' });
    await vi.runAllTimersAsync();

    await result;
    expect(made).toHaveLength(ASSET_RETRY_DELAYS_MS.length + 1);
  });

  it.each(['MODEL_MISMATCH', 'GPU_UNAVAILABLE'] as const)('does not retry %s', async (code) => {
    const { create, made } = workers([failed(code)]);

    await expect(loadHandDetector(new AbortController().signal, create)).rejects.toMatchObject({ code });
    expect(made).toHaveLength(1);
  });

  it('ends the worker when the visitor leaves while it loads', async () => {
    const { create, made } = workers([null]);
    const abort = new AbortController();
    const result = expect(loadHandDetector(abort.signal, create)).rejects.toThrow();
    abort.abort();

    await result;
    expect(made[0]!.terminate).toHaveBeenCalled();
  });
});

describe('recordDetection', () => {
  function run(fps: number, seconds: number, meter = startMeter(0), from = 0) {
    let tooSlow = false;
    for (let index = 1; index <= fps * seconds; index += 1) {
      const recorded = recordDetection(meter, from + (index * 1000) / fps);
      meter = recorded.meter;
      tooSlow ||= recorded.tooSlow;
    }
    return { meter, tooSlow };
  }

  it('stays quiet at 15 fps or more', () => {
    expect(run(30, 20).tooSlow).toBe(false);
    expect(run(16, 20).tooSlow).toBe(false);
  });

  it('warns only after 5 slow seconds in a row', () => {
    expect(run(10, 4).tooSlow).toBe(false);
    expect(run(10, 6).tooSlow).toBe(true);
  });

  it('starts over after a fast second', () => {
    const slow = run(10, 4);
    const fast = run(30, 2, slow.meter, 4000);
    expect(run(10, 4, fast.meter, 6000).tooSlow).toBe(false);
  });
});

describe('practice files', () => {
  it('names the folder after the installed MediaPipe, which the Python side uses too', () => {
    const { dependencies } = JSON.parse(readFileSync(path.join(WEB, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
    const version = dependencies['@mediapipe/tasks-vision'];

    expect(WASM_PATH).toBe(`/mediapipe/wasm-${version}`);
    expect(readFileSync(path.join(WEB, '..', 'ml', 'requirements.txt'), 'utf8')).toContain(`mediapipe==${version}\n`);
  });

  it('ships the hand model the checksum belongs to', () => {
    const model = readFileSync(path.join(WEB, 'public', HAND_MODEL_PATH));
    expect(createHash('sha256').update(model).digest('hex')).toBe(HAND_MODEL_SHA256);
  });
});

describe('environmentError', () => {
  it('checks the screen first, since no camera helps on a phone', () => {
    expect(environmentError({ hasCameraApi: false, smallScreen: true })).toBe('SMALL_SCREEN');
    expect(environmentError({ hasCameraApi: false, smallScreen: false })).toBe('INSECURE_CONTEXT');
    expect(environmentError({ hasCameraApi: true, smallScreen: false })).toBeNull();
  });
});
