'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';
import { deleteMyAccount, exportMyData } from '@/features/account/actions';
import { DELETE_CONFIRMATION } from '@/features/account/constants';
import type { ActionError } from '@/features/account/service';

const SECONDARY = 'inline-flex min-h-11 w-fit cursor-pointer items-center rounded-control border border-muted/60 px-4 font-medium';
const DANGER = 'inline-flex min-h-11 w-fit cursor-pointer items-center rounded-control border-2 border-danger px-5 font-semibold text-danger aria-disabled:opacity-50';

function errorText(error: ActionError | 'network'): string {
  if (error === 'not_configured') return 'Fitur ini belum bisa dipakai di server ini karena kunci layanan akunnya belum dipasang.';
  if (error === 'not_signed_in') return 'Sesi masuk sudah berakhir. Masuk lagi, lalu coba sekali lagi.';
  if (error === 'wrong_confirmation') return `Ketik ${DELETE_CONFIRMATION} persis seperti itu untuk menghapus akun.`;
  return 'Permintaan tidak berhasil. Coba lagi sebentar lagi.';
}

/** Saves a JSON file through a temporary link; nothing leaves the browser except the download itself. */
function download(data: unknown, now: Date) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `isyaread-data-${now.toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Export and delete on /akun (brief §9, §18 promise 4, F2-08). */
export function AccountData() {
  const router = useRouter();
  const confirmId = useId();
  const [exportState, setExportState] = useState<{ kind: 'idle' | 'working' | 'done' } | { kind: 'failed'; message: string }>({ kind: 'idle' });
  const [confirmation, setConfirmation] = useState('');
  const [deleteState, setDeleteState] = useState<{ kind: 'idle' | 'working' } | { kind: 'failed'; message: string }>({ kind: 'idle' });

  const onExport = async () => {
    setExportState({ kind: 'working' });
    try {
      const result = await exportMyData();
      if (!result.ok) return setExportState({ kind: 'failed', message: errorText(result.error) });
      download(result.data, new Date());
      setExportState({ kind: 'done' });
    } catch {
      setExportState({ kind: 'failed', message: errorText('network') });
    }
  };

  const ready = confirmation.trim() === DELETE_CONFIRMATION;
  const onDelete = async (event: FormEvent) => {
    event.preventDefault();
    if (!ready || deleteState.kind === 'working') return;
    setDeleteState({ kind: 'working' });
    try {
      const result = await deleteMyAccount({ confirmation });
      if (!result.ok) return setDeleteState({ kind: 'failed', message: errorText(result.error) });
      // refresh makes the header read the session again, which switches progress back to this browser.
      router.push('/akun?dihapus=1');
      router.refresh();
    } catch {
      setDeleteState({ kind: 'failed', message: errorText('network') });
    }
  };

  return (
    <>
      <section aria-labelledby="unduh-data" className="flex flex-col gap-3">
        <h2 id="unduh-data" className="text-2xl font-semibold">
          Unduh data
        </h2>
        <p>Satu berkas JSON berisi profil, progress pelajaran, tanda paham, riwayat kuis beserta jawabannya, antrean ulang, dan laporan isyarat dari akun ini.</p>
        <button type="button" onClick={onExport} aria-disabled={exportState.kind === 'working'} className={SECONDARY}>
          {exportState.kind === 'working' ? 'Menyiapkan berkas…' : 'Unduh data saya'}
        </button>
        <div role="status">
          {exportState.kind === 'done' && <p>Berkas sudah diunduh.</p>}
          {exportState.kind === 'failed' && <p className="text-danger">{exportState.message}</p>}
        </div>
      </section>

      <section aria-labelledby="hapus-akun" className="flex flex-col gap-3">
        <h2 id="hapus-akun" className="text-2xl font-semibold">
          Hapus akun
        </h2>
        <p>
          Menghapus akun menghapus profil dan semua progress yang tersimpan di akun ini. Ini tidak bisa dibatalkan. Progress di
          browser ini tidak ikut terhapus; hapus lewat halaman Privasi kalau perlu.
        </p>
        <form onSubmit={onDelete} className="flex flex-col gap-3">
          <label htmlFor={confirmId} className="font-medium">
            Ketik {DELETE_CONFIRMATION} untuk mengonfirmasi
          </label>
          <input
            id={confirmId}
            type="text"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="min-h-11 max-w-sm rounded-control border border-muted/60 bg-surface px-3"
          />
          <button type="submit" aria-disabled={!ready || deleteState.kind === 'working'} className={DANGER}>
            {deleteState.kind === 'working' ? 'Menghapus akun…' : 'Hapus akun'}
          </button>
        </form>
        <div role="status">{deleteState.kind === 'failed' && <p className="text-danger">{deleteState.message}</p>}</div>
      </section>
    </>
  );
}
