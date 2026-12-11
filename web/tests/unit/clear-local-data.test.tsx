import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClearLocalData } from '@/features/privacy/clear-local-data';

const START = 'Hapus data isyaread di browser ini';

function seed() {
  window.localStorage.setItem('isyarat:v1:progress', '{"lessons":{},"signs":{}}');
  window.localStorage.setItem('isyarat:v1:system', 'bisindo');
  window.localStorage.setItem('situs-lain', 'tetap');
}

describe('ClearLocalData', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('asks before deleting and moves focus to the confirm button', () => {
    seed();
    render(<ClearLocalData />);

    fireEvent.click(screen.getByRole('button', { name: START }));

    expect(screen.getByText(/Hapus progress dan pengaturan isyaread di browser ini\?/)).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ya, hapus' }));
    expect(window.localStorage.getItem('isyarat:v1:progress')).not.toBeNull();
  });

  it('deletes only isyaread keys, says so, and returns focus to the start button', () => {
    seed();
    render(<ClearLocalData />);

    fireEvent.click(screen.getByRole('button', { name: START }));
    fireEvent.click(screen.getByRole('button', { name: 'Ya, hapus' }));

    expect(window.localStorage.getItem('isyarat:v1:progress')).toBeNull();
    expect(window.localStorage.getItem('isyarat:v1:system')).toBeNull();
    expect(window.localStorage.getItem('situs-lain')).toBe('tetap');
    expect(screen.getByRole('status').textContent).toBe('Data isyaread di browser ini sudah dihapus.');
    const start = screen.getByRole('button', { name: START });
    expect(document.activeElement).toBe(start);
    expect(start.getAttribute('aria-disabled')).toBe('true');
  });

  it('keeps everything when cancelled', () => {
    seed();
    render(<ClearLocalData />);

    fireEvent.click(screen.getByRole('button', { name: START }));
    fireEvent.click(screen.getByRole('button', { name: 'Batal' }));

    expect(window.localStorage.getItem('isyarat:v1:progress')).not.toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: START }));
  });

  it('says there is nothing to delete, and the button does nothing', () => {
    render(<ClearLocalData />);

    fireEvent.click(screen.getByRole('button', { name: START }));

    expect(screen.queryByRole('button', { name: 'Ya, hapus' })).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Tidak ada data isyaread yang tersimpan di browser ini.');
  });

  it('reports when the browser refuses', () => {
    seed();
    render(<ClearLocalData />);
    fireEvent.click(screen.getByRole('button', { name: START }));
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Ya, hapus' }));

    expect(screen.getByRole('status').textContent).toMatch(/browser ini menolak akses penyimpanan lokal/);
  });
});
