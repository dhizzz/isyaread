import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountData } from '@/features/account/account-data';

const actions = vi.hoisted(() => ({ exportMyData: vi.fn(), deleteMyAccount: vi.fn() }));
vi.mock('@/features/account/actions', () => actions);
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => {
  vi.resetAllMocks();
  URL.createObjectURL = vi.fn(() => 'blob:isyaread');
  URL.revokeObjectURL = vi.fn();
});

describe('AccountData', () => {
  it('downloads the account data as a JSON file', async () => {
    actions.exportMyData.mockResolvedValue({ ok: true, data: { profile: { display_name: 'Sari' } } });
    const clicks: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicks.push(this.download);
    });
    render(<AccountData />);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Unduh data saya' })));
    expect(clicks).toHaveLength(1);
    expect(clicks[0]).toMatch(/^isyaread-data-\d{4}-\d{2}-\d{2}\.json$/);
    expect(screen.getByText('Berkas sudah diunduh.')).toBeDefined();
  });

  it('says why an export failed', async () => {
    actions.exportMyData.mockResolvedValue({ ok: false, error: 'not_configured' });
    render(<AccountData />);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Unduh data saya' })));
    expect(screen.getByText(/kunci layanan akunnya belum dipasang/)).toBeDefined();
  });

  it('deletes only after the confirmation is typed, and says so when it fails', async () => {
    actions.deleteMyAccount.mockResolvedValue({ ok: false, error: 'server_error' });
    render(<AccountData />);
    const button = screen.getByRole('button', { name: 'Hapus akun' });
    await act(async () => fireEvent.click(button));
    expect(actions.deleteMyAccount).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-disabled')).toBe('true');

    fireEvent.change(screen.getByLabelText('Ketik HAPUS AKUN untuk mengonfirmasi'), { target: { value: 'HAPUS AKUN' } });
    expect(button.getAttribute('aria-disabled')).toBe('false');
    await act(async () => fireEvent.click(button));
    expect(actions.deleteMyAccount).toHaveBeenCalledWith({ confirmation: 'HAPUS AKUN' });
    expect(screen.getByText('Permintaan tidak berhasil. Coba lagi sebentar lagi.')).toBeDefined();
    expect(router.push).not.toHaveBeenCalled();

    actions.deleteMyAccount.mockResolvedValue({ ok: true });
    await act(async () => fireEvent.click(button));
    expect(router.push).toHaveBeenCalledWith('/akun?dihapus=1');
    expect(router.refresh).toHaveBeenCalled();
  });
});
