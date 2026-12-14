import type { PracticeErrorCode } from '@/features/practice/errors';

export type Landmark = { x: number; y: number; z: number };

export type Handedness = 'Left' | 'Right';

/**
 * One hand (brief §7). Coordinates are 0..1 on the raw, unmirrored frame; `handedness` is the hand of the person, after
 * HANDEDNESS_SWAP.
 */
export type Hand = { landmarks: Landmark[]; handedness: Handedness; handednessScore: number };

/** Everything read from one camera frame (brief §7). Holds points only, never the picture. */
export type FrameResult = { tMs: number; imageWidth: number; imageHeight: number; hands: Hand[] };

export type Delegate = 'GPU' | 'CPU';

export type DetectorErrorCode = Extract<PracticeErrorCode, 'ASSET_FAILED' | 'MODEL_MISMATCH' | 'GPU_UNAVAILABLE'>;

export type DetectorRequest = { type: 'load' } | { type: 'detect'; bitmap: ImageBitmap; tMs: number };

export type DetectorResponse =
  | { type: 'loaded'; delegate: Delegate }
  | { type: 'detected'; frame: FrameResult; detectMs: number }
  | { type: 'failed'; code: DetectorErrorCode; reason: string };
