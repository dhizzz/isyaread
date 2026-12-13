'use client';

import { useEffect } from 'react';
import { syncAccount } from '@/features/account/guest-merge';
import { setMode } from '@/features/progress/account-store';

/**
 * Tells the progress hooks where progress lives once the header has read the session (U42), after moving this
 * browser's guest progress into the account (F2-07). Renders nothing. When the server cannot keep progress yet (no
 * secret key), a signed-in learner keeps progress in this browser.
 */
export function AccountSync({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    if (!signedIn) {
      setMode({ kind: 'guest' });
      return;
    }
    let current = true;
    void syncAccount().then((outcome) => {
      if (!current) return;
      if (outcome.kind === 'account') setMode({ kind: 'account', snapshot: outcome.snapshot });
      else if (outcome.kind === 'guest') setMode({ kind: 'guest' });
      else setMode({ kind: 'account', snapshot: null });
    });
    return () => {
      current = false;
    };
  }, [signedIn]);
  return null;
}
