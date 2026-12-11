// Guest data on this device: localStorage under versioned keys, isyarat:v1:<name> (Q1, brief "Progress tamu").
// Every read and write is wrapped, because storage throws when the browser blocks it (for example some private
// modes) and setItem throws when it is full. The app then behaves as if nothing was stored.

export const STORAGE_PREFIX = 'isyarat:v1:';
const CHANGE_EVENT = 'isyarat:v1:change';

export function storageKey(name: string): string {
  return `${STORAGE_PREFIX}${name}`;
}

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The stored text, or null when nothing is stored or storage is unavailable. */
export function readStored(name: string): string | null {
  try {
    return browserStorage()?.getItem(storageKey(name)) ?? null;
  } catch {
    return null;
  }
}

/** Stores a value, or removes it when given null. Returns false when storage is full or blocked. */
export function writeStored(name: string, value: string | null): boolean {
  try {
    const storage = browserStorage();
    if (!storage) return false;
    if (value === null) storage.removeItem(storageKey(name));
    else storage.setItem(storageKey(name), value);
  } catch {
    return false;
  }
  // The storage event only reaches other tabs, so this tab is told directly.
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return true;
}

/** For useSyncExternalStore: other tabs report through `storage`, this tab through the custom event. */
export function subscribeStored(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** Removes every isyaread value on this device (the privacy page's delete button). Returns false when blocked. */
export function clearAllStored(): boolean {
  try {
    const storage = browserStorage();
    if (!storage) return false;
    // Keys are collected first, since removing while walking the index would skip entries.
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(
      (key): key is string => key?.startsWith(STORAGE_PREFIX) ?? false,
    );
    for (const key of keys) storage.removeItem(key);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return true;
}

/** Whether anything of isyaread is stored on this device. */
export function hasStored(): boolean {
  try {
    const storage = browserStorage();
    if (!storage) return false;
    return Array.from({ length: storage.length }, (_, index) => storage.key(index)).some(
      (key) => key?.startsWith(STORAGE_PREFIX) ?? false,
    );
  } catch {
    return false;
  }
}
