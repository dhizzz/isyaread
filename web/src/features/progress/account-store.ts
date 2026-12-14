import type { AccountSnapshot } from '@/features/account/store';

/**
 * Where progress lives right now (U42). `pending` until the header has read the session; `guest` keeps progress in
 * this browser; `account` keeps it on the server, with the last snapshot it returned (null when it could not be
 * read). Kept in a module, like the guest store, so every component sees the same state.
 */
export type ProgressMode = { kind: 'pending' } | { kind: 'guest' } | { kind: 'account'; snapshot: AccountSnapshot | null };

const PENDING: ProgressMode = { kind: 'pending' };
let mode: ProgressMode = PENDING;
const listeners = new Set<() => void>();

export const getMode = (): ProgressMode => mode;
export const getServerMode = (): ProgressMode => PENDING;

export function setMode(next: ProgressMode): void {
  mode = next;
  for (const listener of listeners) listener();
}

/** Replaces the account snapshot, if the learner is still signed in. */
export function setSnapshot(snapshot: AccountSnapshot): void {
  if (mode.kind === 'account') setMode({ kind: 'account', snapshot });
}

export function subscribeMode(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** For tests. */
export function resetMode(): void {
  setMode(PENDING);
}
