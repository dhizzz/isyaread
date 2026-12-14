import { ASSET_RETRY_DELAYS_MS } from '@/features/practice/config';
import type { Delegate, DetectorErrorCode, DetectorRequest, DetectorResponse, FrameResult } from '@/features/practice/detector/protocol';

export class DetectorError extends Error {
  readonly code: DetectorErrorCode;

  constructor(code: DetectorErrorCode, reason: string) {
    super(`${code}: ${reason}`);
    this.name = 'DetectorError';
    this.code = code;
  }
}

/** `detectMs` is MediaPipe alone; `totalMs` adds copying the frame and the trip to the worker and back. */
export type Detection = { frame: FrameResult; detectMs: number; totalMs: number };

export type HandDetector = {
  delegate: Delegate;
  /** One frame at a time: wait for the answer before sending the next. */
  detect(video: HTMLVideoElement, tMs: number): Promise<Detection>;
  close(): void;
};

type WorkerLike = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>;

const createWorker = (): WorkerLike => new Worker(new URL('./detector.worker.ts', import.meta.url), { type: 'module' });

/** Starts the detector worker once. `signal` ends it, also while it is still loading. */
async function startDetector(signal: AbortSignal, newWorker: () => WorkerLike): Promise<HandDetector> {
  const worker = newWorker();
  let rejectPending: ((reason: unknown) => void) | null = null;
  const close = () => {
    worker.terminate();
    signal.removeEventListener('abort', close);
    rejectPending?.(signal.reason ?? new DOMException('Detektor ditutup', 'AbortError'));
  };
  signal.addEventListener('abort', close);

  const ask = (message: DetectorRequest, transfer: Transferable[] = []) =>
    new Promise<Exclude<DetectorResponse, { type: 'failed' }>>((resolve, reject) => {
      rejectPending = reject;
      worker.onmessage = ({ data }: MessageEvent<DetectorResponse>) =>
        data.type === 'failed' ? reject(new DetectorError(data.code, data.reason)) : resolve(data);
      worker.onerror = (event) => reject(new DetectorError('ASSET_FAILED', event.message || 'worker'));
      worker.postMessage(message, transfer);
    });

  try {
    const loaded = await ask({ type: 'load' });
    if (loaded.type !== 'loaded') throw new DetectorError('ASSET_FAILED', loaded.type);
    return {
      delegate: loaded.delegate,
      close,
      async detect(video, tMs) {
        const startedAt = performance.now();
        const bitmap = await createImageBitmap(video);
        const answer = await ask({ type: 'detect', bitmap, tMs }, [bitmap]);
        if (answer.type !== 'detected') throw new DetectorError('ASSET_FAILED', answer.type);
        return { frame: answer.frame, detectMs: answer.detectMs, totalMs: performance.now() - startedAt };
      },
    };
  } catch (error) {
    close();
    throw error;
  }
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Loads the hand detector. A failed download is tried again by itself with growing waits; a model with the wrong
 * checksum or a browser without WebGL is not, since the answer would be the same.
 */
export async function loadHandDetector(signal: AbortSignal, newWorker: () => WorkerLike = createWorker): Promise<HandDetector> {
  for (let attempt = 0; ; attempt += 1) {
    signal.throwIfAborted();
    try {
      return await startDetector(signal, newWorker);
    } catch (error) {
      const delay = ASSET_RETRY_DELAYS_MS[attempt];
      const worthRetrying = error instanceof DetectorError && error.code === 'ASSET_FAILED';
      if (signal.aborted || !worthRetrying || delay === undefined) throw error;
      await wait(delay, signal);
    }
  }
}
