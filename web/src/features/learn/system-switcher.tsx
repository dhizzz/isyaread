'use client';

import { SYSTEMS, type SignSystem } from '@isyaread/content';
import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import { SYSTEM_INFO } from '@/features/learn/systems';
import {
  getSystemPreference,
  saveSystemPreference,
  subscribeSystemPreference,
} from '@/features/learn/system-preference';

// The server cannot see localStorage, so it renders with no choice and the client fills it in after hydration.
const noPreferenceOnServer = () => null;

export function useSystemPreference(): SignSystem | null {
  return useSyncExternalStore(subscribeSystemPreference, getSystemPreference, noPreferenceOnServer);
}

/** Header links to each system's modules; the remembered one is marked (US-01). */
export function SystemSwitcher() {
  const preferred = useSystemPreference();
  return (
    <nav aria-label="Sistem isyarat">
      {/* The negative margin lines the last link's text up with the header edge, as NavLinks does. */}
      <ul className="-mr-3 flex items-center gap-1">
        {SYSTEMS.map((system) => (
          <li key={system}>
            <Link
              href={`/belajar/${system}`}
              // "true" marks the current item of a set, here the chosen system (WAI-ARIA aria-current).
              aria-current={preferred === system ? 'true' : undefined}
              className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-medium text-muted underline-offset-4 hover:underline [&[aria-current]]:font-bold [&[aria-current]]:text-text [&[aria-current]]:underline"
            >
              {SYSTEM_INFO[system].name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Placed on a system's module page: opening it is how a visitor chooses that system. */
export function RememberSystem({ system }: { system: SignSystem }) {
  useEffect(() => {
    saveSystemPreference(system);
  }, [system]);
  return null;
}
