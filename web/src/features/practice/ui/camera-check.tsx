'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CameraController, type CameraDevice } from '@/features/practice/camera/camera-controller';
import { watchFrames } from '@/features/practice/camera/video-frames';
import { REDUCED_DETECT_FPS } from '@/features/practice/config';
import { DetectorError, loadHandDetector, type HandDetector } from '@/features/practice/detector/hand-detector';
import type { Delegate } from '@/features/practice/detector/protocol';
import { recordDetection, startMeter } from '@/features/practice/detector/speed-meter';
import { environmentError, SMALL_SCREEN_QUERY } from '@/features/practice/environment';
import { ERROR_MESSAGES, type ErrorMessage, type VisibleErrorCode } from '@/features/practice/errors';

type Status =
  | { kind: 'off' }
  | { kind: 'requesting' }
  | { kind: 'loading' }
  | { kind: 'running'; delegate: Delegate }
  | { kind: 'error'; code: VisibleErrorCode };

const STATUS_TEXT: Record<Status['kind'], string> = {
  off: 'Kamera mati.',
  requesting: 'Menunggu izin kamera…',
  loading: 'Kamera menyala. Memuat pembaca tangan…',
  running: 'Kamera menyala.',
  error: 'Kamera mati.',
};

const BUTTON = 'inline-flex min-h-11 w-fit items-center justify-center rounded-control px-5 font-semibold';

function subscribeSmallScreen(onChange: () => void): () => void {
  const query = window.matchMedia(SMALL_SCREEN_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** What blocks the practice on this device. The server cannot know, so it renders nothing yet. */
function useEnvironmentError(): VisibleErrorCode | null | 'checking' {
  return useSyncExternalStore<VisibleErrorCode | null | 'checking'>(
    subscribeSmallScreen,
    () =>
      environmentError({
        // Browsers leave mediaDevices out on pages that are not served over HTTPS.
        hasCameraApi: navigator.mediaDevices !== undefined,
        smallScreen: window.matchMedia(SMALL_SCREEN_QUERY).matches,
      }),
    () => 'checking',
  );
}

/** Turns the camera on, reads hands from it on this device, and explains every way that can fail (brief §13). */
export function CameraCheck() {
  const blocked = useEnvironmentError();
  const [status, setStatus] = useState<Status>({ kind: 'off' });
  const [tooSlow, setTooSlow] = useState(false);
  const [hands, setHands] = useState(0);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [cameraId, setCameraId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  /** Ends everything the current start began: frames, detector, and camera. */
  const stopRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
  }, []);

  useEffect(() => {
    const turnOff = () => {
      stop();
      // Next.js keeps a page it navigated away from, so its state must not say the camera is still on.
      setStatus({ kind: 'off' });
    };
    // Covers closing the tab and leaving the site, where React does not clean up.
    window.addEventListener('pagehide', turnOff);
    return () => {
      window.removeEventListener('pagehide', turnOff);
      turnOff();
    };
  }, [stop]);

  const start = async (deviceId: string | null) => {
    stop();
    const video = videoRef.current;
    if (!video) return;
    const abort = new AbortController();
    const { signal } = abort;
    const fail = (code: VisibleErrorCode) => {
      if (signal.aborted) return;
      stop();
      setStatus({ kind: 'error', code });
    };
    const camera = new CameraController(navigator.mediaDevices, () => fail('CAMERA_LOST'));
    stopRef.current = () => {
      abort.abort();
      camera.stop();
      video.srcObject = null;
    };
    setTooSlow(false);
    setHands(0);
    setStatus({ kind: 'requesting' });

    const opened = await camera.open(deviceId);
    if (signal.aborted) return;
    if (!opened.ok) {
      // The silent codes never leave the controller; null means a newer start took over.
      if (opened.code !== null && opened.code in ERROR_MESSAGES) fail(opened.code as VisibleErrorCode);
      return;
    }
    video.srcObject = opened.stream;
    setStatus({ kind: 'loading' });
    setCameraId(opened.deviceId);
    void camera.list().then((list) => {
      if (!signal.aborted) setCameras(list);
    });

    let detector: HandDetector;
    try {
      await video.play();
      detector = await loadHandDetector(signal);
    } catch (error) {
      fail(error instanceof DetectorError ? error.code : 'CAMERA_BUSY');
      return;
    }
    if (signal.aborted) return;
    setStatus({ kind: 'running', delegate: detector.delegate });
    readHands(video, detector, signal, { onHands: setHands, onSlow: () => setTooSlow(true), onError: fail });
  };

  if (blocked === 'checking') return null;
  const on = status.kind === 'requesting' || status.kind === 'loading' || status.kind === 'running';
  const shownError = status.kind === 'error' ? status.code : on ? null : blocked;
  const message = shownError && ERROR_MESSAGES[shownError];

  const onButton = () => {
    if (on) {
      stop();
      setStatus({ kind: 'off' });
    } else if (status.kind === 'error' && status.code === 'MODEL_MISMATCH') {
      window.location.reload();
    } else {
      void start(cameraId);
    }
  };

  return (
    <section aria-label="Kamera" className="flex flex-col gap-3" data-delegate={status.kind === 'running' ? status.delegate : undefined}>
      <p role="status" className="font-medium">
        {STATUS_TEXT[status.kind]}
      </p>
      {message && <ErrorPanel message={message} tone="danger" />}
      {/* One button that changes its label, so keyboard focus stays on it. */}
      {(on || !message || message.retry !== null) && (
        <button
          type="button"
          onClick={onButton}
          className={`${BUTTON} ${on ? 'border border-muted/60' : 'bg-primary text-on-primary'}`}
        >
          {on ? 'Matikan kamera' : (message?.retry ?? 'Nyalakan kamera')}
        </button>
      )}
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label="Gambar dari kamera, seperti cermin"
        // Mirrored on screen only; the detector reads the raw frame (brief §13).
        className={`w-full max-w-[640px] -scale-x-100 rounded-card bg-surface ${on && status.kind !== 'requesting' ? '' : 'hidden'}`}
      />
      {status.kind === 'running' && (
        <p>{hands === 0 ? 'Tangan belum terlihat. Masukkan seluruh telapak ke bingkai.' : `Tangan terbaca: ${hands}`}</p>
      )}
      {status.kind === 'running' && tooSlow && <ErrorPanel message={ERROR_MESSAGES.TOO_SLOW} tone="warning" />}
      {on && cameras.length > 1 && (
        <label className="flex w-fit flex-col gap-1">
          Pilih kamera
          <select
            value={cameraId ?? ''}
            onChange={(event) => void start(event.target.value)}
            className="min-h-11 rounded-control border border-muted/60 bg-surface px-3"
          >
            {cameras.map((camera) => (
              <option key={camera.id} value={camera.id}>
                {camera.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </section>
  );
}

function ErrorPanel({ message, tone }: { message: ErrorMessage; tone: 'danger' | 'warning' }) {
  return (
    <div
      role="alert"
      className={`flex flex-col gap-2 rounded-card border bg-surface p-4 ${tone === 'danger' ? 'border-danger/60' : 'border-warning/60'}`}
    >
      <p className="font-semibold">{message.title}</p>
      {message.steps.length === 1 ? (
        <p>{message.steps[0]}</p>
      ) : (
        <ul className="list-disc pl-6">
          {message.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

type ReadingEvents = { onHands(count: number): void; onSlow(): void; onError(code: VisibleErrorCode): void };

/** The frame loop (brief §14): skips frames while one is being read, and slows down once TOO_SLOW was reached. */
function readHands(video: HTMLVideoElement, detector: HandDetector, signal: AbortSignal, events: ReadingEvents): void {
  let busy = false;
  let minGapMs = 0;
  let lastSent = -Infinity;
  let meter = startMeter(performance.now());
  // A hidden tab gets no frames, which must not count as slow.
  document.addEventListener('visibilitychange', () => (meter = startMeter(performance.now())), { signal });

  const stopFrames = watchFrames(video, (now) => {
    if (busy || document.hidden || now - lastSent < minGapMs) return;
    busy = true;
    lastSent = now;
    detector.detect(video, now).then(
      (found) => {
        busy = false;
        if (signal.aborted) return;
        events.onHands(found.length);
        if (minGapMs > 0) return;
        const recorded = recordDetection(meter, performance.now());
        meter = recorded.meter;
        if (recorded.tooSlow) {
          minGapMs = 1000 / REDUCED_DETECT_FPS;
          events.onSlow();
        }
      },
      (error: unknown) => {
        if (!signal.aborted) events.onError(error instanceof DetectorError ? error.code : 'ASSET_FAILED');
      },
    );
  });
  signal.addEventListener('abort', stopFrames);
}
