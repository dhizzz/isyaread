'use client';

import { useSyncExternalStore } from 'react';
import { emptyProgress, type GuestProgress } from '@/features/progress/guest-progress';
import { getMode, getServerMode, subscribeMode, type ProgressMode } from '@/features/progress/account-store';
import { useGuestProgress } from '@/features/progress/use-guest-progress';
import { DEFAULT_TIMEZONE } from '@/features/review/schedule';

export type ProgressView = {
  mode: ProgressMode['kind'];
  progress: GuestProgress;
  timezone: string;
  /** Signed in, but the account's progress could not be read; progress is then empty, not real. */
  unavailable: boolean;
};

const EMPTY = emptyProgress();

/**
 * The progress pages show: the account's when signed in, else this browser's. While the session is still being
 * read, this browser's is shown; anything written then is merged into the account afterwards (F2-07).
 */
export function useProgress(): ProgressView {
  const mode = useSyncExternalStore(subscribeMode, getMode, getServerMode);
  const guest = useGuestProgress();
  if (mode.kind === 'account') {
    return {
      mode: 'account',
      progress: mode.snapshot?.progress ?? EMPTY,
      timezone: mode.snapshot?.timezone ?? DEFAULT_TIMEZONE,
      unavailable: mode.snapshot === null,
    };
  }
  return { mode: mode.kind, progress: guest, timezone: DEFAULT_TIMEZONE, unavailable: false };
}
