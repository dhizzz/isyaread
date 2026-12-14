import { MIN_ACCEPTABLE_FPS, TOO_SLOW_AFTER_MS } from '@/features/practice/config';

/**
 * Says when detection has stayed below MIN_ACCEPTABLE_FPS for TOO_SLOW_AFTER_MS (brief §13 TOO_SLOW). Counts finished
 * detections per second; a single slow second does not trigger it.
 */
export type SpeedMeter = { windowStart: number; count: number; slowSince: number | null };

const WINDOW_MS = 1000;

export const startMeter = (now: number): SpeedMeter => ({ windowStart: now, count: 0, slowSince: null });

export function recordDetection(meter: SpeedMeter, now: number): { meter: SpeedMeter; tooSlow: boolean } {
  const count = meter.count + 1;
  const elapsed = now - meter.windowStart;
  if (elapsed < WINDOW_MS) return { meter: { ...meter, count }, tooSlow: false };
  const slow = (count * 1000) / elapsed < MIN_ACCEPTABLE_FPS;
  const slowSince = slow ? (meter.slowSince ?? meter.windowStart) : null;
  return {
    meter: { windowStart: now, count: 0, slowSince },
    tooSlow: slowSince !== null && now - slowSince >= TOO_SLOW_AFTER_MS,
  };
}
