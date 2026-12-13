'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SignPlayer } from '@/features/learn/player/sign-player';
import { reviewItems, type GuestProgress } from '@/features/progress/guest-progress';
import { saveReview, type ReviewSave } from '@/features/progress/progress-writes';
import { useProgress } from '@/features/progress/use-progress';
import { reviewQuestion, type SignQuestion } from '@/features/quiz/generator';
import { Feedback } from '@/features/quiz/quiz-runner';
import type { ReviewMaterial } from '@/features/review/review-data';
import { dueQueue, formatDay, nextDueDate, todayIn } from '@/features/review/schedule';

const BUTTON = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-muted/60 px-4 font-medium';
const PRIMARY = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 font-semibold text-on-primary aria-disabled:opacity-50';
const OPTION =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-control border border-muted/60 px-4 py-2 has-checked:border-primary has-checked:font-semibold has-disabled:cursor-default';
const LINK = 'inline-flex min-h-11 items-center underline underline-offset-4';

type Session =
  | { kind: 'empty'; nextDue: string | null }
  | { kind: 'running'; questions: SignQuestion[]; current: number; chosen: number | null; checked: boolean; right: number; save: ReviewSave | 'saving' | null };

function newSeed(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random());
}

function startSession(progress: GuestProgress, timezone: string, material: ReviewMaterial): Session {
  const today = todayIn(timezone, new Date());
  const items = reviewItems(progress).filter((item) => material.pools[item.signSlug] !== undefined);
  const queue = dueQueue(items, today);
  if (queue.length === 0) return { kind: 'empty', nextDue: nextDueDate(items, today) };
  const seed = newSeed();
  const questions = queue.map((item, index) => reviewQuestion(item.signSlug, material.pools[item.signSlug]!, `${seed}-${index}`));
  return { kind: 'running', questions, current: 0, chosen: null, checked: false, right: 0, save: null };
}

/**
 * Today's review queue (brief §9, §12; F2-05). The queue is taken once when the page knows where progress lives, so
 * signs answered in this session do not drop out of the count mid-way. Each sign is a meaning question with three
 * distractors from its module; every answer is saved as it is checked.
 */
export function ReviewRunner({ material }: { material: ReviewMaterial }) {
  const { mode, progress, timezone, unavailable } = useProgress();
  const [session, setSession] = useState<Session | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // The queue is taken once, as soon as the page knows where progress lives (React's "adjusting state while
  // rendering" pattern, so no effect runs just to copy it).
  if (session === null && mode !== 'pending' && !unavailable) setSession(startSession(progress, timezone, material));

  const current = session?.kind === 'running' ? session.current : -1;
  const checked = session?.kind === 'running' && session.checked;
  useEffect(() => {
    if (current > 0) headingRef.current?.focus();
  }, [current]);
  useEffect(() => {
    if (checked) nextRef.current?.focus();
  }, [checked]);

  if (unavailable) return <p role="status">Antrean ulang tidak bisa dimuat dari akun kamu. Coba muat ulang halaman ini.</p>;
  if (session === null) return <p className="text-muted">Memuat antrean ulang…</p>;

  if (session.kind === 'empty') {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-lg font-medium">Tidak ada ulangan hari ini.</p>
        <p>
          {session.nextDue
            ? `Ulangan berikutnya: ${formatDay(session.nextDue)}.`
            : 'Isyarat yang salah dijawab di kuis akan muncul di sini mulai besok.'}
        </p>
        <Link href="/belajar" className={LINK}>
          Lanjut belajar
        </Link>
      </div>
    );
  }

  const { questions } = session;
  if (session.current >= questions.length) {
    return (
      <div className="flex flex-col items-start gap-2">
        <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
          Ulangan hari ini selesai
        </h2>
        <p>
          Benar {session.right} dari {questions.length}. Isyarat yang salah muncul lagi besok.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/progress" className={LINK}>
            Lihat progress
          </Link>
          <Link href="/belajar" className={LINK}>
            Lanjut belajar
          </Link>
        </div>
      </div>
    );
  }

  const question = questions[session.current]!;
  const target = material.signs[question.sign];
  const correct = session.chosen === question.answerIndex;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (session.checked) {
      setSession({ ...session, current: session.current + 1, chosen: null, checked: false, save: null });
      return;
    }
    if (session.chosen === null) return;
    const answer = question.options[session.chosen]!;
    setSession({ ...session, checked: true, right: session.right + (correct ? 1 : 0), save: 'saving' });
    const index = session.current;
    void saveReview(question.sign, answer).then((save) =>
      setSession((value) => (value?.kind === 'running' && value.current === index ? { ...value, save } : value)),
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex max-w-2xl flex-col gap-4" aria-labelledby="soal-ulang">
      <h2 id="soal-ulang" ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
        Isyarat {session.current + 1} dari {questions.length}
      </h2>
      <p className="text-lg">Apa arti isyarat ini?</p>
      {/* key: each sign starts with a fresh player. */}
      {target && <SignPlayer key={session.current} sign={target} label="soal" />}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Pilih arti</legend>
        {question.options.map((slug, index) => (
          <label key={`${session.current}-${slug}`} className={OPTION}>
            <input
              type="radio"
              name="jawaban"
              checked={session.chosen === index}
              disabled={session.checked}
              onChange={() => setSession({ ...session, chosen: index })}
              className="size-5 accent-primary"
            />
            {material.signs[slug]?.gloss ?? slug}
          </label>
        ))}
      </fieldset>

      <div aria-live="polite" className="flex flex-col gap-1">
        {session.checked && (
          <Feedback correct={correct} correctAnswer={target?.gloss ?? question.sign} />
        )}
        {session.save !== null && session.save !== 'saving' && session.save.kind === 'failed' && (
          <p className="text-danger">{session.save.message}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {session.checked ? (
          <button ref={nextRef} type="submit" className={PRIMARY}>
            {session.current === questions.length - 1 ? 'Selesai' : 'Isyarat berikutnya'}
          </button>
        ) : (
          <button type="submit" aria-disabled={session.chosen === null} className={PRIMARY}>
            Periksa
          </button>
        )}
        {!session.checked && session.chosen === null && <p className="text-sm text-muted">Pilih jawaban dulu.</p>}
        <Link href="/progress" className={BUTTON}>
          Berhenti
        </Link>
      </div>
    </form>
  );
}
