import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReportForm } from '@/features/report/report-form';

const actions = vi.hoisted(() => ({ reportSign: vi.fn() }));
vi.mock('@/features/report/actions', () => actions);

beforeEach(() => {
  vi.resetAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  window.location.hash = '';
});

async function send() {
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Kirim laporan' })));
}

describe('ReportForm', () => {
  it('sends the chosen reason and note, then confirms', async () => {
    actions.reportSign.mockResolvedValue({ ok: true });
    render(<ReportForm signSlug="bisindo-a" gloss="A" />);
    fireEvent.click(screen.getByRole('button', { name: 'Lapor isyarat A' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Bentuk isyarat keliru' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Catatan (tidak wajib)' }), { target: { value: 'ibu jari terlipat' } });
    await send();
    expect(actions.reportSign).toHaveBeenCalledWith({ signSlug: 'bisindo-a', reason: 'wrong_shape', note: 'ibu jari terlipat' });
    expect(screen.getByText('Terima kasih, laporanmu tersimpan.')).toBeDefined();
  });

  it('asks for a reason before sending anything', async () => {
    render(<ReportForm signSlug="bisindo-a" gloss="A" />);
    fireEvent.click(screen.getByRole('button', { name: 'Lapor isyarat A' }));
    await send();
    expect(actions.reportSign).not.toHaveBeenCalled();
    expect(screen.getByText('Pilih salah satu alasan dulu.')).toBeDefined();
  });

  it('says when the hourly limit is reached', async () => {
    actions.reportSign.mockResolvedValue({ ok: false, error: 'rate_limited' });
    render(<ReportForm signSlug="bisindo-a" gloss="A" />);
    fireEvent.click(screen.getByRole('button', { name: 'Lapor isyarat A' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Lainnya' }));
    await send();
    expect(screen.getByText(/Batas laporan untuk satu jam ini sudah tercapai/)).toBeDefined();
  });

  it('opens with "video rusak" chosen when the player error panel links here', () => {
    window.location.hash = '#lapor-video-rusak';
    render(<ReportForm signSlug="bisindo-a" gloss="A" />);
    expect((screen.getByRole('radio', { name: 'Video rusak atau tidak bisa diputar' }) as HTMLInputElement).checked).toBe(true);
  });

  it('keeps the note to 500 characters in the field', () => {
    render(<ReportForm signSlug="bisindo-a" gloss="A" />);
    fireEvent.click(screen.getByRole('button', { name: 'Lapor isyarat A' }));
    expect(screen.getByRole('textbox', { name: 'Catatan (tidak wajib)' }).getAttribute('maxlength')).toBe('500');
  });
});
