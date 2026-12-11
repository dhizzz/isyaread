import { useSyncExternalStore } from 'react';
import { emptyProgress, parseProgress, type GuestProgress } from '@/features/progress/guest-progress';
import { readStored, storageKey, subscribeStored, writeStored } from '@/lib/local-store';

const NAME = 'progress';
export const PROGRESS_KEY = storageKey(NAME);

// useSyncExternalStore needs the same object back while the store is unchanged, so the parsed value is kept until
// the stored text changes.
let cache: { raw: string | null; value: GuestProgress } | null = null;

export function getProgress(): GuestProgress {
  const raw = readStored(NAME);
  if (cache?.raw !== raw) cache = { raw, value: parseProgress(raw) };
  return cache.value;
}

// The server has no localStorage, so pages render without progress and fill it in after hydration.
const SERVER_PROGRESS = emptyProgress();
const getServerProgress = () => SERVER_PROGRESS;

/** Applies a change and stores it. Returns false when the browser refused to store it. */
export function updateProgress(change: (progress: GuestProgress) => GuestProgress): boolean {
  const current = getProgress();
  const next = change(current);
  return next === current || writeStored(NAME, JSON.stringify(next));
}

export function useGuestProgress(): GuestProgress {
  return useSyncExternalStore(subscribeStored, getProgress, getServerProgress);
}
