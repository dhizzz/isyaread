import { HANDEDNESS_TEST_AGREEMENT, HANDEDNESS_TEST_FRAMES } from '@/features/practice/config';
import type { Hand, Handedness } from '@/features/practice/detector/protocol';

/** Counts what the detector calls one raised hand (brief §14 "Label tangan kiri dan kanan"). */
export type HandednessCount = { Left: number; Right: number };
export type HandednessCounts = Record<Handedness, HandednessCount | null>;

export type HandednessVerdict = 'correct' | 'reversed' | 'unclear';

export const EMPTY_COUNT: HandednessCount = { Left: 0, Right: 0 };

/** Frames without a hand, or with two, do not say which label belongs to the raised one. */
export function countHand(count: HandednessCount, hands: readonly Hand[]): HandednessCount {
  const [hand, other] = hands;
  if (!hand || other) return count;
  return { ...count, [hand.handedness]: count[hand.handedness] + 1 };
}

export const countedFrames = ({ Left, Right }: HandednessCount): number => Left + Right;
export const isComplete = (count: HandednessCount): boolean => countedFrames(count) >= HANDEDNESS_TEST_FRAMES;

/**
 * Needs both hands: a detector that calls every hand "Right" would pass a test with the right hand alone. Returns null
 * until both were counted.
 */
export function handednessVerdict(counts: HandednessCounts): HandednessVerdict | null {
  const { Left, Right } = counts;
  if (!Left || !Right || !isComplete(Left) || !isComplete(Right)) return null;
  const shares = [Left.Left / countedFrames(Left), Right.Right / countedFrames(Right)];
  if (shares.every((share) => share >= HANDEDNESS_TEST_AGREEMENT)) return 'correct';
  if (shares.every((share) => share <= 1 - HANDEDNESS_TEST_AGREEMENT)) return 'reversed';
  return 'unclear';
}
