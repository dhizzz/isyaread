import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ErrorPage from '@/app/error';

describe('ErrorPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('explains the failure and retries on request', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const retry = vi.fn();
    const error = new Error('render failed');

    render(<ErrorPage error={error} retry={retry} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Halaman gagal dimuat' })).toBeDefined();
    expect(consoleError).toHaveBeenCalledWith(error);
    fireEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: 'Kembali ke beranda' }).getAttribute('href')).toBe('/');
  });
});
