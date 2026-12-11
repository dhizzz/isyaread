'use client';

import { useSyncExternalStore } from 'react';
import type { GuestProgress } from '@/features/progress/guest-progress';
import { getProgress, getServerProgress, subscribeProgress } from '@/features/progress/progress-store';

// Kept apart from progress-store so server pages can import the store's key without pulling in a client hook.
export function useGuestProgress(): GuestProgress {
  return useSyncExternalStore(subscribeProgress, getProgress, getServerProgress);
}
