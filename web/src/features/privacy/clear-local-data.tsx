'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { clearAllStored, hasStored, subscribeStored } from '@/lib/local-store';

type Step = 'idle' | 'confirm' | 'done' | 'failed';

const BUTTON = 'inline-flex min-h-11 items-center justify-center rounded-control border px-4 font-medium';

/** Deletes everything isyaread keeps on this device, after a second press to confirm (brief §9, privacy). */
export function ClearLocalData() {
  // The server cannot see localStorage, so it renders as if something were stored and the client corrects it.
  const stored = useSyncExternalStore(subscribeStored, hasStored, () => true);
  const [step, setStep] = useState<Step>('idle');
  const confirmRef = useRef<HTMLButtonElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  // The pressed button disappears at every step, so focus moves to the control that replaced it: the confirm button
  // when asked, the start button after deleting or cancelling. Nothing moves on the first render.
  const moveFocusRef = useRef(false);

  useEffect(() => {
    if (!moveFocusRef.current) return;
    moveFocusRef.current = false;
    (step === 'confirm' ? confirmRef : startRef).current?.focus();
  }, [step]);

  const go = (next: Step) => {
    moveFocusRef.current = true;
    setStep(next);
  };
  const ask = () => go('confirm');
  const cancel = () => go('idle');
  const clear = () => go(clearAllStored() ? 'done' : 'failed');

  return (
    <div className="flex flex-col items-start gap-3">
      {step === 'confirm' ? (
        <div role="group" aria-labelledby="hapus-tanya" className="flex flex-col items-start gap-3">
          <p id="hapus-tanya" className="font-medium">
            Hapus progress dan pengaturan isyaread di browser ini? Ini tidak bisa dibatalkan.
          </p>
          <div className="flex flex-wrap gap-2">
            <button ref={confirmRef} type="button" onClick={clear} className={`${BUTTON} border-danger text-danger`}>
              Ya, hapus
            </button>
            <button type="button" onClick={cancel} className={`${BUTTON} border-muted/60`}>
              Batal
            </button>
          </div>
        </div>
      ) : (
        <button
          ref={startRef}
          type="button"
          // aria-disabled rather than disabled keeps the button focusable, so focus has somewhere to return to
          // after the data is gone.
          onClick={() => stored && ask()}
          aria-disabled={!stored}
          className={`${BUTTON} border-muted/60 aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
        >
          Hapus data isyaread di browser ini
        </button>
      )}
      <p role="status" className="text-sm">
        {step === 'done' && 'Data isyaread di browser ini sudah dihapus.'}
        {step === 'failed' && 'Data tidak bisa dihapus karena browser ini menolak akses penyimpanan lokal.'}
        {step === 'idle' && !stored && 'Tidak ada data isyaread yang tersimpan di browser ini.'}
      </p>
    </div>
  );
}
