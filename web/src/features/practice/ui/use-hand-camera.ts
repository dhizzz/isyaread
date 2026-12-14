'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { CameraController, type CameraDevice } from '@/features/practice/camera/camera-controller';
import { watchFrames } from '@/features/practice/camera/video-frames';
import { REDUCED_DETECT_FPS } from '@/features/practice/config';
import { DetectorError, loadHandDetector, type Detection, type HandDetector } from '@/features/practice/detector/hand-detector';
import type { Delegate } from '@/features/practice/detector/protocol';
import { recordDetection, startMeter } from '@/features/practice/detector/speed-meter';
import { environmentError, SMALL_SCREEN_QUERY } from '@/features/practice/environment';
import { ERROR_MESSAGES, type VisibleErrorCode } from '@/features/practice/errors';

export type CameraStatus =
  | { kind: 'off' }
  | { kind: 'requesting' }
  | { kind: 'loading' }
  | { kind: 'running'; delegate: Delegate }
  | { kind: 'error'; code: VisibleErrorCode };

export type HandCamera = {
  blocked: VisibleErrorCode | null | 'checking';
  status: CameraStatus;
  tooSlow: boolean;
  cameras: CameraDevice[];
  cameraId: string | null;
  start(deviceId: string | null): Promise<void>;
  turnOff(): void;
};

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

/**
 * The camera and the hand detector behind one start and one stop. `onDetection` gets every frame that was read. Both
 * end when the visitor leaves the page.
 */
export function useHandCamera(videoRef: RefObject<HTMLVideoElement | null>, onDetection: (detection: Detection) => void): HandCamera {
  const blocked = useEnvironmentError();
  const [status, setStatus] = useState<CameraStatus>({ kind: 'off' });
  const [tooSlow, setTooSlow] = useState(false);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [cameraId, setCameraId] = useState<string | null>(null);
  /** Ends everything the current start began: frames, detector, and camera. */
  const stopRef = useRef<(() => void) | null>(null);

  const onDetectionRef = useRef(onDetection);
  useEffect(() => {
    onDetectionRef.current = onDetection;
  });

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
  }, []);

  const turnOff = useCallback(() => {
    stop();
    // Next.js keeps a page it navigated away from, so its state must not say the camera is still on.
    setStatus({ kind: 'off' });
  }, [stop]);

  useEffect(() => {
    // Covers closing the tab and leaving the site, where React does not clean up.
    window.addEventListener('pagehide', turnOff);
    return () => {
      window.removeEventListener('pagehide', turnOff);
      turnOff();
    };
  }, [turnOff]);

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
    readHands(video, detector, signal, {
      onDetection: (detection) => onDetectionRef.current(detection),
      onSlow: () => setTooSlow(true),
      onError: fail,
    });
  };

  return { blocked, status, tooSlow, cameras, cameraId, start, turnOff };
}

type ReadingEvents = { onDetection(detection: Detection): void; onSlow(): void; onError(code: VisibleErrorCode): void };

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
      (detection) => {
        busy = false;
        if (signal.aborted) return;
        events.onDetection(detection);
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
