import { MIN_SCREEN_WIDTH } from '@/features/practice/config';
import type { VisibleErrorCode } from '@/features/practice/errors';

/** What has to be true before the camera is asked for (brief §13, status `checking`). */
export function environmentError(environment: { hasCameraApi: boolean; smallScreen: boolean }): VisibleErrorCode | null {
  if (environment.smallScreen) return 'SMALL_SCREEN';
  return environment.hasCameraApi ? null : 'INSECURE_CONTEXT';
}

/** Matches phones, tablets, and narrow windows. `pointer: coarse` is about the main pointer, so touch laptops pass. */
export const SMALL_SCREEN_QUERY = `(max-width: ${MIN_SCREEN_WIDTH - 1}px), (pointer: coarse)`;
