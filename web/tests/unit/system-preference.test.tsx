import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readSystemPreference,
  saveSystemPreference,
  SYSTEM_PREFERENCE_KEY,
} from '@/features/learn/system-preference';
import { RememberSystem, SystemSwitcher } from '@/features/learn/system-switcher';

function switcherLink(name: string) {
  return screen.getByRole('navigation', { name: 'Sistem isyarat' }).querySelector(`a[href="/belajar/${name}"]`);
}

describe('readSystemPreference', () => {
  it('reads a stored system and ignores anything else', () => {
    const storage = (value: string | null) => ({ getItem: () => value });
    expect(readSystemPreference(storage('sibi'))).toBe('sibi');
    expect(readSystemPreference(storage('asl'))).toBeNull();
    expect(readSystemPreference(storage(null))).toBeNull();
    expect(readSystemPreference(null)).toBeNull();
  });
});

describe('system preference in the browser', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('links both systems and marks none before a choice', () => {
    render(<SystemSwitcher />);

    expect(switcherLink('bisindo')?.textContent).toBe('BISINDO');
    expect(switcherLink('sibi')?.textContent).toBe('SIBI');
    expect(screen.getByRole('navigation', { name: 'Sistem isyarat' }).querySelector('[aria-current]')).toBeNull();
  });

  it('remembers the system whose page was opened and marks it in the switcher', () => {
    render(
      <>
        <SystemSwitcher />
        <RememberSystem system="sibi" />
      </>,
    );

    expect(window.localStorage.getItem(SYSTEM_PREFERENCE_KEY)).toBe('sibi');
    expect(switcherLink('sibi')?.getAttribute('aria-current')).toBe('true');
    expect(switcherLink('bisindo')?.hasAttribute('aria-current')).toBe(false);
  });

  it('follows a choice made in another tab', () => {
    render(<SystemSwitcher />);

    act(() => {
      window.localStorage.setItem(SYSTEM_PREFERENCE_KEY, 'bisindo');
      window.dispatchEvent(new StorageEvent('storage', { key: SYSTEM_PREFERENCE_KEY }));
    });

    expect(switcherLink('bisindo')?.getAttribute('aria-current')).toBe('true');
  });

  it('keeps working when the browser refuses storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    render(<SystemSwitcher />);

    expect(() => act(() => saveSystemPreference('sibi'))).not.toThrow();
    expect(screen.getByRole('navigation', { name: 'Sistem isyarat' }).querySelector('[aria-current]')).toBeNull();
  });
});
