'use client';

import * as actions from '@/features/account/actions';
import type { AccountSnapshot } from '@/features/account/store';
import { isEmptyProgress } from '@/features/progress/guest-progress';
import { clearProgress, getProgress, updateProgress } from '@/features/progress/progress-store';

export type SyncOutcome =
  | { kind: 'account'; snapshot: AccountSnapshot }
  /** The server cannot keep progress yet, or the session ended: progress stays in this browser. */
  | { kind: 'guest' }
  | { kind: 'failed' };

function newMergeId(): string {
  return crypto.randomUUID();
}

/** At most this many rounds, for guest progress written while a merge was on its way. */
const MAX_ROUNDS = 3;

/**
 * Loads the account's progress at login and moves this browser's guest progress into it, once (brief §12, F2-07).
 * The guest data is named with a merge id before it is sent, and the server merges each id once, so a retry or a
 * second tab cannot merge it twice. Once merged, the guest copy is removed from this browser.
 */
export async function syncAccount(): Promise<SyncOutcome> {
  try {
    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      let guest = getProgress();
      if (isEmptyProgress(guest)) break;
      if (!guest.mergeId) {
        const mergeId = newMergeId();
        // Storage may be blocked; the merge still runs once with this id, and there is nothing stored to repeat.
        updateProgress((stored) => ({ ...stored, mergeId }));
        guest = { ...getProgress(), mergeId };
      }
      const result = await actions.mergeGuestProgress({ mergeId: guest.mergeId, progress: guest });
      if (!result.ok) return result.error === 'not_configured' || result.error === 'not_signed_in' ? { kind: 'guest' } : { kind: 'failed' };
      if (JSON.stringify(getProgress()) === JSON.stringify(guest)) {
        clearProgress();
        return { kind: 'account', snapshot: result.snapshot };
      }
      // Something was written in this browser while the merge was on its way: send it again under a new id.
      updateProgress((stored) => ({ ...stored, mergeId: newMergeId() }));
    }
    const result = await actions.getMyProgress();
    if (result.ok) return { kind: 'account', snapshot: result.snapshot };
    return result.error === 'not_configured' || result.error === 'not_signed_in' ? { kind: 'guest' } : { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
