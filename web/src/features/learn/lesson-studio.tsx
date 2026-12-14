'use client';

import type { Sign } from '@isyaread/content';
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { NAME_MAX_LETTERS, nameWords, spellWords, type SpelledWord } from '@/features/learn/lesson';
import { entryHref } from '@/features/dictionary/search';
import { SignPlayer } from '@/features/learn/player/sign-player';
import {
  getCharacterShortcuts,
  saveCharacterShortcuts,
  subscribeCharacterShortcuts,
} from '@/features/learn/shortcut-preference';
import { signStepShortcut, stepSignIndex } from '@/features/learn/shortcuts';
import { SignInfo } from '@/features/learn/sign-info';
import type { LessonEntry } from '@/features/learn/catalog';
import { useLessonLock } from '@/features/learn/use-lesson-lock';
import { isUnderstood, understoodCount } from '@/features/progress/guest-progress';
import { LOCAL_SAVE_FAILED, markUnderstood, openLesson, type WriteFailure } from '@/features/progress/progress-writes';
import { useProgress } from '@/features/progress/use-progress';
import { BROKEN_VIDEO_HASH } from '@/features/report/constants';

type Props = {
  lessonSlug: string;
  /** The lesson to pass before this one, or null for the first of the module. */
  previous: LessonEntry['previous'];
  /** The lesson's signs, in teaching order. Must not be empty. */
  lessonSigns: Sign[];
  /** Every sign the page can show: the lesson's own plus letters of spelled words taught earlier. */
  signs: Sign[];
  words: SpelledWord[];
  /** Where to go once every sign of the lesson is marked: the next lesson, or the module list. */
  nextStep: { href: string; label: string };
  /** Review lessons teach every letter, so the visitor can spell their own name with them (brief §11, B1 review). */
  spellName: boolean;
};

const BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-control border border-muted/60 px-4 font-medium aria-disabled:cursor-not-allowed aria-disabled:opacity-50';
// The current sign is filled and bold, so it is not marked by hue alone (brief §10).
const SIGN_BUTTON =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-muted/60 text-lg font-medium aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:font-bold aria-pressed:text-on-primary';
// Pressed shows a filled button with a tick instead of an empty circle, so the state does not rest on color.
const UNDERSTOOD_BUTTON =
  'group inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-primary px-4 font-medium text-primary aria-pressed:bg-primary aria-pressed:text-on-primary';

function CheckIcon({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={`shrink-0 fill-current ${className}`}>
      <path fillRule="evenodd" d="M13.8 4.2 6.5 11.5 2.2 7.2l1-1 3.3 3.2 6.3-6.2 1 1Z" />
    </svg>
  );
}

/** The interactive part of a lesson page: one player, the sign list beside it, and the spelled words (brief §9). */
export function LessonStudio({ lessonSlug, previous, lessonSigns, signs, words, nextStep, spellName }: Props) {
  const [currentSlug, setCurrentSlug] = useState(lessonSigns[0]?.slug ?? '');
  const [saveFailed, setSaveFailed] = useState<WriteFailure | null>(null);
  // Lives only in this component: the name is never stored or sent anywhere.
  const [name, setName] = useState('');
  const { progress } = useProgress();
  const lock = useLessonLock(lessonSlug, previous).kind;
  // The server cannot see localStorage, so it renders the default (on) and the client corrects it after hydration.
  const characterShortcuts = useSyncExternalStore(subscribeCharacterShortcuts, getCharacterShortcuts, () => true);
  const bySlug = new Map(signs.map((sign) => [sign.slug, sign]));
  const current = bySlug.get(currentSlug) ?? lessonSigns[0];
  const index = lessonSigns.findIndex((sign) => sign.slug === currentSlug);

  const step = (direction: -1 | 1) => {
    const next = lessonSigns[stepSignIndex(index, lessonSigns.length, direction)];
    if (next) setCurrentSlug(next.slug);
  };

  // Opening the page is what puts a lesson in progress (brief, lesson statuses). Without storage it simply is not
  // recorded, which the page does not need to mention until the visitor marks a sign. It waits until the header
  // knows whether the learner is signed in. A locked lesson reached by its address is not recorded: a started lesson
  // stays open (U41), so one visit would undo the lock.
  useEffect(() => {
    if (lock === 'unlocked') void openLesson(lessonSlug);
  }, [lessonSlug, lock]);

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
  const understood = isUnderstood(progress, current.slug);
  const understoodTotal = understoodCount(progress, lessonSigns.map((sign) => sign.slug));
  const finished = understoodTotal === lessonSigns.length;

  const spelledName = nameWords(name);
  const nameSpelling = spellWords(
    spelledName.words,
    new Map(lessonSigns.filter((sign) => sign.type === 'letter').map((sign) => [sign.gloss, sign])),
  );

  const wordList = (list: SpelledWord[]) => (
    <ul className="flex flex-col gap-3">
      {list.map(({ word, letters }, wordIndex) => (
        // A typed name can repeat a word, so the index keeps keys unique.
        <li key={`${wordIndex}-${word}`}>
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
  );

  const toggleUnderstood = () => {
    void markUnderstood(current.slug, !understood).then(setSaveFailed);
  };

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
          <SignPlayer
            sign={current}
            showCredit={false}
            keyboardShortcuts={characterShortcuts}
            reportHref={`${entryHref(current)}#${BROKEN_VIDEO_HASH}`}
          />
          <div className="flex flex-wrap gap-2">
            {/* aria-disabled rather than disabled keeps focus on the button at either end of the list. A click there
                does nothing because stepSignIndex stops at the ends. */}
            <button type="button" aria-disabled={atStart} onClick={() => step(-1)} className={BUTTON}>
              Sebelumnya
            </button>
            <button type="button" aria-disabled={atEnd} onClick={() => step(1)} className={BUTTON}>
              Berikutnya
            </button>
            {/* US-04. A toggle, so a mark made by mistake can be taken back. */}
            <button type="button" aria-pressed={understood} onClick={toggleUnderstood} className={`${UNDERSTOOD_BUTTON} sm:ml-auto`}>
              <CheckIcon className="hidden size-4 group-aria-pressed:block" />
              <span aria-hidden="true" className="size-4 rounded-full border-2 border-current group-aria-pressed:hidden" />
              Sudah paham
            </button>
          </div>
          {/* Always present, so screen readers announce the message when it appears. */}
          <div role="status">
            {saveFailed ? (
              <p className="rounded-card border border-danger p-4">
                {saveFailed === LOCAL_SAVE_FAILED
                  ? 'Tanda tidak bisa disimpan karena browser ini menolak penyimpanan lokal, misalnya di mode pribadi.'
                  : 'Tanda belum tersimpan ke akun kamu. Coba tekan lagi sebentar lagi.'}
              </p>
            ) : (
              finished && (
                <div className="flex flex-col items-start gap-2 rounded-card border border-success p-4">
                  <p className="font-medium">Semua isyarat di pelajaran ini sudah ditandai paham.</p>
                  <Link href={nextStep.href} className="inline-flex min-h-11 items-center underline underline-offset-4">
                    {nextStep.label}
                  </Link>
                </div>
              )
            )}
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
          <p className="text-sm text-muted">
            {understoodTotal} dari {lessonSigns.length} sudah paham
          </p>
          {/* Five columns fit the 16rem aside at the 44px target size, so a five-letter lesson stays on one row. */}
          <ul className="grid grid-cols-5 gap-2">
            {lessonSigns.map((sign) => (
              <li key={sign.slug}>
                <button
                  type="button"
                  aria-pressed={sign.slug === currentSlug}
                  // An explicit name keeps "A, sudah paham" the same in every browser; it still starts with the
                  // visible letter (WCAG 2.5.3).
                  aria-label={isUnderstood(progress, sign.slug) ? `${sign.gloss}, sudah paham` : undefined}
                  onClick={() => setCurrentSlug(sign.slug)}
                  className={`${SIGN_BUTTON} relative w-full`}
                >
                  {sign.gloss}
                  {isUnderstood(progress, sign.slug) && <CheckIcon className="absolute top-0.5 right-0.5 size-3" />}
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
          {wordList(words)}
        </section>
      )}

      {spellName && (
        <section aria-labelledby="eja-nama" className="flex flex-col gap-3">
          <h2 id="eja-nama" className="text-2xl font-semibold">
            Eja nama kamu
          </h2>
          <p>Ketik namamu, lalu pilih tiap huruf untuk memutar isyaratnya. Nama ini tidak disimpan dan tidak dikirim ke mana pun.</p>
          <label className="flex max-w-sm flex-col gap-1">
            <span className="font-medium">Nama</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={NAME_MAX_LETTERS * 2}
              autoComplete="off"
              spellCheck={false}
              className="min-h-11 rounded-control border border-muted/60 bg-surface px-3"
            />
          </label>
          {spelledName.skipped && <p className="text-sm text-muted">Angka dan tanda baca dilewati. Yang dieja hanya huruf A sampai Z.</p>}
          {spelledName.truncated && <p className="text-sm text-muted">Hanya {NAME_MAX_LETTERS} huruf pertama yang dieja.</p>}
          {wordList(nameSpelling)}
        </section>
      )}
    </>
  );
}
