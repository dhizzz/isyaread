import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { accountLabel, LOGIN_ERRORS, loginErrorMessage, loginErrorPath } from '@/features/auth/account';
import { AccountNav } from '@/features/auth/account-nav';

describe('accountLabel', () => {
  it('prefers the profile name, then the email', () => {
    expect(accountLabel('Sari Dewi', 'sari@example.com')).toBe('Sari Dewi');
    expect(accountLabel(null, 'sari@example.com')).toBe('sari@example.com');
    expect(accountLabel('   ', 'sari@example.com')).toBe('sari@example.com');
  });

  it('falls back to a generic label when neither is usable', () => {
    expect(accountLabel(undefined, undefined)).toBe('Akun Google');
    expect(accountLabel(42, {})).toBe('Akun Google');
  });
});

describe('login errors', () => {
  it('maps each known code to its message and builds its path', () => {
    for (const [code, message] of Object.entries(LOGIN_ERRORS)) {
      expect(loginErrorMessage(code)).toBe(message);
    }
    expect(loginErrorPath('batal')).toBe('/masuk?galat=batal');
  });

  it('shows nothing for a missing, repeated, or unknown code', () => {
    expect(loginErrorMessage(undefined)).toBeNull();
    expect(loginErrorMessage(['batal', 'gagal'])).toBeNull();
    expect(loginErrorMessage('toString')).toBeNull();
    expect(loginErrorMessage('<script>')).toBeNull();
  });
});

describe('AccountNav', () => {
  const signOut = vi.fn(async () => {});

  it('offers Masuk to guests', () => {
    render(<AccountNav state={{ kind: 'guest' }} signOutAction={signOut} />);

    expect(screen.getByRole('link', { name: 'Masuk' }).getAttribute('href')).toBe('/masuk');
    expect(screen.queryByRole('button', { name: 'Keluar' })).toBeNull();
  });

  it('shows the account name, linking to the account page, and a Keluar button once signed in', () => {
    render(<AccountNav state={{ kind: 'signed_in', label: 'Sari Dewi' }} signOutAction={signOut} />);

    const name = screen.getByRole('link', { name: 'Sari Dewi' });
    expect(name.getAttribute('title')).toBe('Sari Dewi');
    expect(name.getAttribute('href')).toBe('/akun');
    expect(screen.getByRole('button', { name: 'Keluar' }).getAttribute('type')).toBe('submit');
    expect(screen.queryByRole('link', { name: 'Masuk' })).toBeNull();
  });

  it('shows nothing when login is not set up, rather than a link to a feature that cannot work', () => {
    const { container } = render(<AccountNav state={{ kind: 'unconfigured' }} signOutAction={signOut} />);

    expect(container.innerHTML).toBe('');
  });
});
