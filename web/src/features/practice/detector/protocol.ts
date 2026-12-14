import type { PracticeErrorCode } from '@/features/practice/errors';

export type Landmark = { x: number; y: number; z: number };

/** One hand, in the shape of brief §7 `FrameResult`. Coordinates are 0..1 on the raw, unmirrored frame. */
export type Hand = { landmarks: Landmark[]; handedness: 'Left' | 'Right'; handednessScore: number };

export type Delegate = 'GPU' | 'CPU';

export type DetectorErrorCode = Extract<PracticeErrorCode, 'ASSET_FAILED' | 'MODEL_MISMATCH' | 'GPU_UNAVAILABLE'>;

export type DetectorRequest = { type: 'load' } | { type: 'detect'; bitmap: ImageBitmap; tMs: number };

export type DetectorResponse =
  | { type: 'loaded'; delegate: Delegate }
  | { type: 'detected'; hands: Hand[] }
  | { type: 'failed'; code: DetectorErrorCode; reason: string };
