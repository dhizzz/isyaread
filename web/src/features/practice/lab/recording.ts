import { HANDEDNESS_SWAP, HAND_MODEL_SHA256, MAX_RECORDING_MS } from '@/features/practice/config';
import type { Delegate, FrameResult } from '@/features/practice/detector/protocol';

/** A recording file: hand points and times only. The type has no place for a picture (CLAUDE.md rule 1). */
export type Recording = {
  format: 'isyaread-frames';
  version: 1;
  note: string;
  delegate: Delegate;
  modelSha256: string;
  /** Labels in `frames` already include this swap. */
  handednessSwap: boolean;
  frames: FrameResult[];
};

export const recordedMs = (frames: readonly FrameResult[]): number => (frames.at(-1)?.tMs ?? 0) - (frames[0]?.tMs ?? 0);
export const isFull = (frames: readonly FrameResult[]): boolean => recordedMs(frames) >= MAX_RECORDING_MS;

export function toRecording(frames: FrameResult[], note: string, delegate: Delegate): Recording {
  return {
    format: 'isyaread-frames',
    version: 1,
    note: note.trim(),
    delegate,
    modelSha256: HAND_MODEL_SHA256,
    handednessSwap: HANDEDNESS_SWAP,
    frames,
  };
}

/** For example `frames-huruf-a-20261214-221530.json`, in local time. */
export function recordingFileName(note: string, date: Date): string {
  const slug = note
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return ['frames', slug, day, time].filter(Boolean).join('-') + '.json';
}
