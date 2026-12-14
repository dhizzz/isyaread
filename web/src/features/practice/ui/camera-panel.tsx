'use client';

import type { ReactNode, RefObject } from 'react';
import { ERROR_MESSAGES, type ErrorMessage } from '@/features/practice/errors';
import type { CameraStatus, HandCamera } from '@/features/practice/ui/use-hand-camera';

const STATUS_TEXT: Record<CameraStatus['kind'], string> = {
  off: 'Kamera mati.',
  requesting: 'Menunggu izin kamera…',
  loading: 'Kamera menyala. Memuat pembaca tangan…',
  running: 'Kamera menyala.',
  error: 'Kamera mati.',
};

const BUTTON = 'inline-flex min-h-11 w-fit items-center justify-center rounded-control px-5 font-semibold';

type CameraPanelProps = {
  camera: HandCamera;
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Drawn over the picture and mirrored with it. */
  overlay?: ReactNode;
  /** Shown while hands are being read. */
  children?: ReactNode;
};

/** The camera picture with its button, its status, and every way it can fail (brief §13). */
export function CameraPanel({ camera, videoRef, overlay, children }: CameraPanelProps) {
  const { blocked, status, tooSlow, cameras, cameraId, start, turnOff } = camera;
  if (blocked === 'checking') return null;
  const on = status.kind === 'requesting' || status.kind === 'loading' || status.kind === 'running';
  const shownError = status.kind === 'error' ? status.code : on ? null : blocked;
  const message = shownError && ERROR_MESSAGES[shownError];

  const onButton = () => {
    if (on) {
      turnOff();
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
      {/* Mirrored on screen only; the detector reads the raw frame (brief §13). */}
      <div className={`relative w-full max-w-[640px] -scale-x-100 ${on && status.kind !== 'requesting' ? '' : 'hidden'}`}>
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label="Gambar dari kamera, seperti cermin"
          className="w-full rounded-card bg-surface"
        />
        {overlay}
      </div>
      {status.kind === 'running' && children}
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
