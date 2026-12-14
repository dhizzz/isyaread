import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HANDEDNESS_SWAP, HAND_MODEL_PATH } from '@/features/practice/config';

// The worker's own choices, with MediaPipe replaced. The real library runs in tests/e2e/camera.spec.ts.
const { createFromOptions } = vi.hoisted(() => ({ createFromOptions: vi.fn() }));
vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: { forVisionTasks: async () => ({}) },
  HandLandmarker: { createFromOptions },
}));

const MODEL = new Uint8Array(readFileSync(path.join(import.meta.dirname, '..', '..', 'public', HAND_MODEL_PATH)));
const landmarker = { detectForVideo: vi.fn(() => ({ landmarks: [], handedness: [] })), close: vi.fn() };

function webGl(available: boolean) {
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext = () => (available ? {} : null);
    },
  );
}

const send = (data: unknown) => (self.onmessage as unknown as (event: { data: unknown }) => Promise<void>)({ data });

async function load() {
  const post = vi.spyOn(self, 'postMessage').mockImplementation(() => {});
  await import('@/features/practice/detector/detector.worker');
  await send({ type: 'load' });
  return post.mock.calls[0]?.[0] as unknown;
}

describe('detector worker', () => {
  const fetchModel = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, 'info').mockImplementation(() => {});
    createFromOptions.mockReset().mockResolvedValue(landmarker);
    fetchModel.mockReset().mockImplementation(async () => new Response(MODEL));
    vi.stubGlobal('fetch', fetchModel);
    webGl(true);
  });
  afterEach(() => {
    self.onmessage = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uses the GPU when it works', async () => {
    expect(await load()).toEqual({ type: 'loaded', delegate: 'GPU' });
  });

  it('moves to the CPU when the GPU delegate fails', async () => {
    createFromOptions.mockRejectedValueOnce(new Error('GPU'));

    expect(await load()).toEqual({ type: 'loaded', delegate: 'CPU' });
    expect(createFromOptions.mock.calls.map(([, options]) => (options as { baseOptions: { delegate: string } }).baseOptions.delegate)).toEqual(['GPU', 'CPU']);
  });

  it('says so without WebGL, before downloading anything', async () => {
    webGl(false);

    expect(await load()).toMatchObject({ type: 'failed', code: 'GPU_UNAVAILABLE' });
    expect(fetchModel).not.toHaveBeenCalled();
  });

  it('asks the server again when the cached model is damaged', async () => {
    fetchModel.mockResolvedValueOnce(new Response('rusak'));

    expect(await load()).toEqual({ type: 'loaded', delegate: 'GPU' });
    expect(fetchModel.mock.calls.map(([, options]) => (options as RequestInit).cache)).toEqual(['default', 'reload']);
  });

  it('answers with the size of the raw frame and the hand of the person, and closes the picture', async () => {
    await load();
    const points = Array.from({ length: 21 }, () => ({ x: 0.25, y: 0.5, z: 0, visibility: 0 }));
    landmarker.detectForVideo.mockReturnValueOnce({ landmarks: [points], handedness: [[{ categoryName: 'Left', score: 0.9 }]] } as never);
    const bitmap = { width: 640, height: 480, close: vi.fn() };
    const post = vi.mocked(self.postMessage);
    await send({ type: 'detect', bitmap, tMs: 40 });

    expect(post.mock.lastCall?.[0]).toEqual({
      type: 'detected',
      detectMs: expect.any(Number) as number,
      frame: {
        tMs: 40,
        imageWidth: 640,
        imageHeight: 480,
        hands: [
          {
            landmarks: Array.from({ length: 21 }, () => ({ x: 0.25, y: 0.5, z: 0 })),
            handedness: HANDEDNESS_SWAP ? 'Right' : 'Left',
            handednessScore: 0.9,
          },
        ],
      },
    });
    expect(bitmap.close).toHaveBeenCalled();
  });

  it('refuses a model with the wrong checksum', async () => {
    fetchModel.mockImplementation(async () => new Response('rusak'));

    expect(await load()).toMatchObject({ type: 'failed', code: 'MODEL_MISMATCH' });
    expect(createFromOptions).not.toHaveBeenCalled();
  });

  it('reports a failed download', async () => {
    fetchModel.mockImplementation(async () => new Response('', { status: 503 }));

    expect(await load()).toMatchObject({ type: 'failed', code: 'ASSET_FAILED' });
  });
});
