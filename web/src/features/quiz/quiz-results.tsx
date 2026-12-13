'use client';

import Link from 'next/link';
import { useState, type Ref } from 'react';
import { sequenceOf } from '@/features/learn/player/clip';
import { SequencePlayer, SignPlayer } from '@/features/learn/player/sign-player';
import { PASS_SCORE, type GradedAnswer } from '@/features/quiz/grading';
import type { QuizSign } from '@/features/quiz/quiz-data';

export type NextLesson = { href: string; title: string } | null;

export type SaveState = { kind: 'saving' } | { kind: 'saved' } | { kind: 'failed'; message: string; retry?: () => void };

type Props = {
  score: number;
  total: number;
  passed: boolean;
  answers: readonly GradedAnswer[];
  signs: Record<string, QuizSign>;
  spellings: Record<string, string[]>;
  save: SaveState;
  onRetry: () => void;
  lessonHref: string;
  nextLesson: NextLesson;
  headingRef: Ref<HTMLHeadingElement>;
};

const BUTTON = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-muted/60 px-4 font-medium';
const PRIMARY = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 font-semibold text-on-primary';

const gloss = (signs: Record<string, QuizSign>, slug: string) => signs[slug]?.gloss ?? slug;

function describe(answer: GradedAnswer, signs: Record<string, QuizSign>): { asked: string; given: string } {
  if (answer.questionType === 'fingerspell') {
    return { asked: `Ejaan ${answer.promptKey}`, given: answer.answerValue.trim() === '' ? '(kosong)' : answer.answerValue.trim().toUpperCase() };
  }
  return { asked: `Isyarat ${gloss(signs, answer.promptKey)}`, given: gloss(signs, answer.answerValue) };
}

/**
 * The result screen (brief §9 "Kuis dan hasil"): score, pass status, the wrong questions each with a replay of the
 * right sign, then Ulangi and the next lesson. One player at a time, like the quiz itself.
 */
export function QuizResults({ score, total, passed, answers, signs, spellings, save, onRetry, lessonHref, nextLesson, headingRef }: Props) {
  const wrong = answers.map((answer, index) => ({ answer, number: index + 1 })).filter(({ answer }) => !answer.isCorrect);
  const [playing, setPlaying] = useState<number | null>(null);
  const shown = wrong.find(({ number }) => number === playing)?.answer;

  return (
    <section aria-labelledby="hasil-kuis" className="flex max-w-2xl flex-col gap-4">
      <h2 id="hasil-kuis" ref={headingRef} tabIndex={-1} className="text-2xl font-bold">
        Hasil kuis
      </h2>
      <p className="text-lg">
        Skor <strong>{score}</strong> dari {total}.
      </p>
      <p className={`flex items-center gap-2 font-semibold ${passed ? 'text-success' : 'text-warning'}`}>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-5 shrink-0 fill-current">
          <path
            fillRule="evenodd"
            d={
              passed
                ? 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm3 4.2-1-1-3 3.1-1.4-1.4-1 1 2.4 2.4 4-4.1Z'
                : 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm-.75 3h1.5v4.5h-1.5V4.5Zm0 6h1.5V12h-1.5v-1.5Z'
            }
          />
        </svg>
        {passed ? 'Lulus.' : `Belum lulus. Butuh minimal ${PASS_SCORE} benar.`}
      </p>

      <div aria-live="polite">
        {save.kind === 'saving' && <p className="text-muted">Menyimpan hasil…</p>}
        {save.kind === 'failed' && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-danger">{save.message}</p>
            {save.retry && (
              <button type="button" onClick={save.retry} className={BUTTON}>
                Coba simpan lagi
              </button>
            )}
          </div>
        )}
      </div>

      {wrong.length === 0 ? (
        <p>Semua jawaban benar.</p>
      ) : (
        <div className="flex flex-col gap-3">
          <h3 className="text-xl font-semibold">Soal yang salah</h3>
          <ul className="flex flex-col gap-2">
            {wrong.map(({ answer, number }) => {
              const { asked, given } = describe(answer, signs);
              return (
                <li key={number} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-muted/30 p-3">
                  <span>
                    Soal {number}: {asked}. Jawaban kamu: {given}.
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlaying(number)}
                    aria-pressed={playing === number}
                    className={BUTTON}
                  >
                    Putar ulang soal {number}
                  </button>
                </li>
              );
            })}
          </ul>
          {shown && <Replay answer={shown} signs={signs} spellings={spellings} />}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onRetry} className={passed && nextLesson ? BUTTON : PRIMARY}>
          Ulangi
        </button>
        {passed && nextLesson ? (
          <Link href={nextLesson.href} className={PRIMARY}>
            Pelajaran berikutnya: {nextLesson.title}
          </Link>
        ) : (
          <Link href={lessonHref} className={BUTTON}>
            Kembali ke pelajaran
          </Link>
        )}
      </div>
    </section>
  );
}

function Replay({ answer, signs, spellings }: { answer: GradedAnswer; signs: Record<string, QuizSign>; spellings: Record<string, string[]> }) {
  if (answer.questionType === 'fingerspell') {
    const clips = sequenceOf((spellings[answer.promptKey] ?? []).map((slug) => signs[slug]?.video).filter((video) => video !== undefined));
    return clips ? <SequencePlayer clips={clips} label={`ejaan ${answer.promptKey}`} /> : <p>Video ejaan ini belum bisa diputar.</p>;
  }
  const sign = signs[answer.promptKey];
  return sign ? <SignPlayer sign={sign} label={sign.gloss} /> : null;
}
