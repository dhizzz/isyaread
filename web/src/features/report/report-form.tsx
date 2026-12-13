'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { reportSign } from '@/features/report/actions';
import { BROKEN_VIDEO_HASH, NOTE_MAX, REASON_LABEL, REPORT_REASONS, type ReportReason } from '@/features/report/constants';
import type { ReportError } from '@/features/report/service';

const PRIMARY = 'inline-flex min-h-11 w-fit cursor-pointer items-center rounded-control bg-primary px-5 font-semibold text-on-primary aria-disabled:opacity-50';
const SECONDARY = 'inline-flex min-h-11 w-fit cursor-pointer items-center rounded-control border border-muted/60 px-4 font-medium';

function errorText(error: ReportError | 'network'): string {
  if (error === 'not_configured') return 'Laporan belum bisa dikirim dari server ini karena layanan penyimpanannya belum dipasang.';
  if (error === 'rate_limited') return 'Batas laporan untuk satu jam ini sudah tercapai. Coba lagi nanti.';
  if (error === 'invalid_input') return `Pilih alasan, dan tulis catatan paling banyak ${NOTE_MAX} karakter.`;
  return 'Laporan tidak terkirim. Coba lagi sebentar lagi.';
}

type State = { kind: 'closed' | 'open' | 'sending' | 'sent' } | { kind: 'failed'; message: string };

/**
 * "Lapor" on the dictionary detail page (brief §9, §12, US-17, F3-04). Guests may report. The note is sent as plain
 * text and never rendered back as HTML. The player's error panel links here with #lapor-video-rusak, which opens the
 * form with "video rusak" chosen.
 */
export function ReportForm({ signSlug, gloss }: { signSlug: string; gloss: string }) {
  const headingId = useId();
  const noteId = useId();
  const [state, setState] = useState<State>({ kind: 'closed' });
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash !== `#${BROKEN_VIDEO_HASH}`) return;
      setReason('broken_video');
      setState((current) => (current.kind === 'closed' ? { kind: 'open' } : current));
      sectionRef.current?.scrollIntoView({ block: 'start' });
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (state.kind === 'sending') return;
    if (!reason) return setState({ kind: 'failed', message: 'Pilih salah satu alasan dulu.' });
    setState({ kind: 'sending' });
    try {
      const result = await reportSign({ signSlug, reason, note });
      if (!result.ok) return setState({ kind: 'failed', message: errorText(result.error) });
      setState({ kind: 'sent' });
      setReason(null);
      setNote('');
    } catch {
      setState({ kind: 'failed', message: errorText('network') });
    }
  };

  return (
    <section ref={sectionRef} id={BROKEN_VIDEO_HASH} aria-labelledby={headingId} className="flex max-w-2xl scroll-mt-4 flex-col gap-3">
      <h2 id={headingId} className="text-xl font-semibold">
        Lapor isyarat ini
      </h2>
      {state.kind === 'closed' ? (
        <>
          <p>Bentuknya keliru, daerahnya salah, atau videonya rusak? Laporanmu dipakai untuk memperbaiki konten.</p>
          <button type="button" onClick={() => setState({ kind: 'open' })} className={SECONDARY}>
            Lapor isyarat {gloss}
          </button>
        </>
      ) : state.kind === 'sent' ? (
        <div role="status" className="flex flex-col gap-3">
          <p>Terima kasih, laporanmu tersimpan.</p>
          <button type="button" onClick={() => setState({ kind: 'open' })} className={SECONDARY}>
            Kirim laporan lain
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 font-medium">Alasan</legend>
            {REPORT_REASONS.map((value) => (
              <label key={value} className="flex min-h-11 items-center gap-3">
                <input
                  type="radio"
                  name="reason"
                  value={value}
                  checked={reason === value}
                  onChange={() => setReason(value)}
                  className="size-5"
                />
                {REASON_LABEL[value]}
              </label>
            ))}
          </fieldset>
          <label htmlFor={noteId} className="font-medium">
            Catatan (tidak wajib)
          </label>
          <textarea
            id={noteId}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={NOTE_MAX}
            rows={4}
            aria-describedby={`${noteId}-count`}
            className="rounded-control border border-muted/60 bg-surface p-3"
          />
          <p id={`${noteId}-count`} className="text-sm text-muted">
            {note.length} dari {NOTE_MAX} karakter. Jangan tulis data pribadi di sini.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" aria-disabled={state.kind === 'sending'} className={PRIMARY}>
              {state.kind === 'sending' ? 'Mengirim…' : 'Kirim laporan'}
            </button>
            <button type="button" onClick={() => setState({ kind: 'closed' })} className={SECONDARY}>
              Batal
            </button>
          </div>
          <div role="status">{state.kind === 'failed' && <p className="text-danger">{state.message}</p>}</div>
        </form>
      )}
    </section>
  );
}
