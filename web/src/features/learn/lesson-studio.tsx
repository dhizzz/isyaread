'use client';

import type { Sign } from '@isyaread/content';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { SpelledWord } from '@/features/learn/lesson';
import { SignPlayer } from '@/features/learn/player/sign-player';
import {
  getCharacterShortcuts,
  saveCharacterShortcuts,
  subscribeCharacterShortcuts,
} from '@/features/learn/shortcut-preference';
import { signStepShortcut, stepSignIndex } from '@/features/learn/shortcuts';
import { SignInfo } from '@/features/learn/sign-info';

type Props = {
  /** The lesson's signs, in teaching order. Must not be empty. */
  lessonSigns: Sign[];
  /** Every sign the page can show: the lesson's own plus letters of spelled words taught earlier. */
  signs: Sign[];
  words: SpelledWord[];
};

const BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-control border border-muted/60 px-4 font-medium aria-disabled:cursor-not-allowed aria-disabled:opacity-50';
// The current sign is filled and bold, so it is not marked by hue alone (brief §10).
const SIGN_BUTTON =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-muted/60 text-lg font-medium aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:font-bold aria-pressed:text-on-primary';

/** The interactive part of a lesson page: one player, the sign list beside it, and the spelled words (brief §9). */
export function LessonStudio({ lessonSigns, signs, words }: Props) {
  const [currentSlug, setCurrentSlug] = useState(lessonSigns[0]?.slug ?? '');
  // The server cannot see localStorage, so it renders the default (on) and the client corrects it after hydration.
  const characterShortcuts = useSyncExternalStore(subscribeCharacterShortcuts, getCharacterShortcuts, () => true);
  const bySlug = new Map(signs.map((sign) => [sign.slug, sign]));
  const current = bySlug.get(currentSlug) ?? lessonSigns[0];
  const index = lessonSigns.findIndex((sign) => sign.slug === currentSlug);

  const step = (direction: -1 | 1) => {
    const next = lessonSigns[stepSignIndex(index, lessonSigns.length, direction)];
    if (next) setCurrentSlug(next.slug);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const direction = signStepShortcut(event);
      if (direction === null) return;
      // Arrow keys would otherwise scroll the page sideways.
      event.preventDefault();
      setCurrentSlug((slug) => {
        const from = lessonSigns.findIndex((sign) => sign.slug === slug);
        return lessonSigns[stepSignIndex(from, lessonSigns.length, direction)]?.slug ?? slug;
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lessonSigns]);

  if (!current) return null;
  const atStart = index === 0;
  const atEnd = index === lessonSigns.length - 1;
  const position = index >= 0 ? `Isyarat ${index + 1} dari ${lessonSigns.length}` : 'Huruf dari kata ejaan';

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <section aria-labelledby="isyarat-sekarang" className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="isyarat-sekarang" className="text-4xl font-bold">
              {current.gloss}
            </h2>
            {/* Announces the new sign when the arrows or the list change it. */}
            <p aria-live="polite" className="text-muted">
              {position}: {current.gloss}
            </p>
          </div>
          <SignPlayer sign={current} showCredit={false} keyboardShortcuts={characterShortcuts} />
          <div className="flex flex-wrap gap-2">
            {/* aria-disabled rather than disabled keeps focus on the button at either end of the list. A click there
                does nothing because stepSignIndex stops at the ends. */}
            <button type="button" aria-disabled={atStart} onClick={() => step(-1)} className={BUTTON}>
              Sebelumnya
            </button>
            <button type="button" aria-disabled={atEnd} onClick={() => step(1)} className={BUTTON}>
              Berikutnya
            </button>
          </div>
          <div className="flex flex-col gap-1 text-sm">
            <p className="text-muted">
              Pintasan keyboard: panah kiri dan kanan pindah isyarat. Setelah video dimuat, R mengulang dan 1, 2, 3
              mengganti kecepatan.
            </p>
            <label className="inline-flex min-h-11 items-center gap-3 self-start">
              <input
                type="checkbox"
                checked={characterShortcuts}
                onChange={(event) => saveCharacterShortcuts(event.target.checked)}
                className="size-5 accent-primary"
              />
              Pintasan R, 1, 2, dan 3 aktif
            </label>
          </div>
          <SignInfo sign={current} />
        </section>

        <aside aria-labelledby="daftar-isyarat" className="flex flex-col gap-3">
          <h2 id="daftar-isyarat" className="text-lg font-semibold">
            Isyarat di pelajaran ini
          </h2>
          {/* Five columns fit the 16rem aside at the 44px target size, so a five-letter lesson stays on one row. */}
          <ul className="grid grid-cols-5 gap-2">
            {lessonSigns.map((sign) => (
              <li key={sign.slug}>
                <button
                  type="button"
                  aria-pressed={sign.slug === currentSlug}
                  onClick={() => setCurrentSlug(sign.slug)}
                  className={`${SIGN_BUTTON} w-full`}
                >
                  {sign.gloss}
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {words.length > 0 && (
        <section aria-labelledby="ejaan-kata" className="flex flex-col gap-3">
          <h2 id="ejaan-kata" className="text-2xl font-semibold">
            Ejaan kata
          </h2>
          <p>Pilih huruf untuk memutar isyaratnya, lalu coba eja katanya sendiri dari awal sampai akhir.</p>
          <ul className="flex flex-col gap-3">
            {words.map(({ word, letters }) => (
              <li key={word}>
                {/* The group sits inside the item: a role on the <li> itself would hide it from the list. */}
                <div role="group" aria-label={`Kata ${word}`} className="flex flex-wrap gap-2">
                  {letters.map(({ letter, slug }, position) =>
                    slug === null ? (
                      <span key={position} className={SIGN_BUTTON}>
                        {letter}
                      </span>
                    ) : (
                      <button
                        key={position}
                        type="button"
                        aria-pressed={slug === currentSlug}
                        onClick={() => setCurrentSlug(slug)}
                        className={`${SIGN_BUTTON} px-3`}
                      >
                        {letter}
                      </button>
                    ),
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
