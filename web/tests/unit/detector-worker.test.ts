import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HAND_MODEL_PATH } from '@/features/practice/config';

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

async function load() {
  const post = vi.spyOn(self, 'postMessage').mockImplementation(() => {});
  await import('@/features/practice/detector/detector.worker');
  await (self.onmessage as unknown as (event: { data: unknown }) => Promise<void>)({ data: { type: 'load' } });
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
