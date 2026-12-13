'use client';

import { useEffect } from 'react';
import { getMyProgress } from '@/features/account/actions';
import { setMode } from '@/features/progress/account-store';

/**
 * Tells the progress hooks where progress lives once the header has read the session (U42). Renders nothing.
 * When the server cannot keep progress yet (no secret key), a signed-in learner keeps progress in this browser.
 */
export function AccountSync({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    if (!signedIn) {
      setMode({ kind: 'guest' });
      return;
    }
    let current = true;
    void getMyProgress()
      .then((result) => {
        if (!current) return;
        if (result.ok) setMode({ kind: 'account', snapshot: result.snapshot });
        else if (result.error === 'not_configured' || result.error === 'not_signed_in') setMode({ kind: 'guest' });
        else setMode({ kind: 'account', snapshot: null });
      })
      .catch(() => {
        if (current) setMode({ kind: 'account', snapshot: null });
      });
    return () => {
      current = false;
    };
  }, [signedIn]);
  return null;
}
