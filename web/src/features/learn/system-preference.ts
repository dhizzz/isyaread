import { isSignSystem, type SignSystem } from '@isyaread/content';

// US-01: the chosen system is kept on this device until the account settings take over (F1-08).
export const SYSTEM_PREFERENCE_KEY = 'isyaread:system';
const CHANGE_EVENT = 'isyaread:system-change';

type ReadableStorage = Pick<Storage, 'getItem'>;

/** The stored system, or null when nothing valid is stored. */
export function readSystemPreference(storage: ReadableStorage | null): SignSystem | null {
  const value = storage?.getItem(SYSTEM_PREFERENCE_KEY) ?? null;
  return value !== null && isSignSystem(value) ? value : null;
}

// Reading localStorage throws when the browser blocks storage (for example some private modes). The preference is
// a convenience, so the app then behaves as if none was chosen.
function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getSystemPreference(): SignSystem | null {
  try {
    return readSystemPreference(browserStorage());
  } catch {
    return null;
  }
}

export function saveSystemPreference(system: SignSystem): void {
  try {
    browserStorage()?.setItem(SYSTEM_PREFERENCE_KEY, system);
  } catch {
    // Storage full or blocked: the choice simply is not remembered.
    return;
  }
  // The storage event only reaches other tabs, so this tab is told directly.
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** For useSyncExternalStore: other tabs report through `storage`, this tab through the custom event. */
export function subscribeSystemPreference(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}
