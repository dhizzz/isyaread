'use client';

import { useSyncExternalStore } from 'react';

const subscribeNothing = () => () => {};
const readDemo = () => new URLSearchParams(window.location.search).get('demo') === '1';

/**
 * Demo mode for reviewers (brief §12): `?demo=1` on the module list opens every lesson. Read in the browser, so the
 * prerendered page stays static; the server snapshot is "no demo". Only guests get it, which the caller decides.
 */
export function useDemoParam(): boolean {
  return useSyncExternalStore(subscribeNothing, readDemo, () => false);
}
