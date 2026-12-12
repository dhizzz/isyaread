import { isSignSystem, type SignSystem } from '@isyaread/content';
import { readStored, storageKey, subscribeStored, writeStored } from '@/lib/local-store';

// US-01: the chosen system is kept on this device until the account settings take over (F1-08).
const NAME = 'system';
export const SYSTEM_PREFERENCE_KEY = storageKey(NAME);

/** A stored value as a system, or null when it is missing or not a system. */
export function parseSystemPreference(value: string | null): SignSystem | null {
  return value !== null && isSignSystem(value) ? value : null;
}

export function getSystemPreference(): SignSystem | null {
  return parseSystemPreference(readStored(NAME));
}

/** The preference is a convenience: when storage is full or blocked, the choice simply is not remembered. */
export function saveSystemPreference(system: SignSystem): void {
  writeStored(NAME, system);
}

export const subscribeSystemPreference = subscribeStored;
