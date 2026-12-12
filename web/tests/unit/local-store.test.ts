import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearAllStored, hasStored, readStored, storageKey, subscribeStored, writeStored } from '@/lib/local-store';

describe('local store', () => {
  afterEach(() => {
    // Restored first: one test makes the localStorage getter throw.
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('keeps values under versioned isyarat:v1 keys (Q1)', () => {
    expect(storageKey('progress')).toBe('isyarat:v1:progress');

    expect(writeStored('progress', 'x')).toBe(true);

    expect(window.localStorage.getItem('isyarat:v1:progress')).toBe('x');
    expect(readStored('progress')).toBe('x');
  });

  it('removes a value when given null', () => {
    writeStored('progress', 'x');

    writeStored('progress', null);

    expect(readStored('progress')).toBeNull();
    expect(window.localStorage.length).toBe(0);
  });

  it('tells subscribers in this tab and in other tabs, until they unsubscribe', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeStored(onChange);

    writeStored('progress', 'x');
    window.dispatchEvent(new StorageEvent('storage', { key: storageKey('progress') }));
    expect(onChange).toHaveBeenCalledTimes(2);

    unsubscribe();
    writeStored('progress', 'y');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('reports a failed write without throwing and without telling subscribers', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    const onChange = vi.fn();
    const unsubscribe = subscribeStored(onChange);

    expect(writeStored('progress', 'x')).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('reads nothing when the browser blocks storage', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(readStored('progress')).toBeNull();
    expect(writeStored('progress', 'x')).toBe(false);
  });

  it('clears every isyaread value and leaves other sites alone', () => {
    writeStored('progress', 'x');
    writeStored('system', 'sibi');
    window.localStorage.setItem('situs-lain', 'tetap');
    const onChange = vi.fn();
    const unsubscribe = subscribeStored(onChange);
    expect(hasStored()).toBe(true);

    expect(clearAllStored()).toBe(true);

    expect(hasStored()).toBe(false);
    expect(window.localStorage.getItem('situs-lain')).toBe('tetap');
    expect(onChange).toHaveBeenCalledOnce();
    unsubscribe();
  });
});
