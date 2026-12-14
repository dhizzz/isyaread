'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { SequencePlayer, SignPlayer } from '@/features/learn/player/sign-player';
import { sequenceOf } from '@/features/learn/player/clip';
import { saveQuiz } from '@/features/progress/progress-writes';
import { useProgress } from '@/features/progress/use-progress';
import { buildQuiz, type FingerspellQuestion, type SignQuestion } from '@/features/quiz/generator';
import { answersFromSession, gradeQuiz, isPassing, type QuizGrade } from '@/features/quiz/grading';
import type { QuizData, QuizSign } from '@/features/quiz/quiz-data';
import { QuizResults, type NextLesson, type SaveState } from '@/features/quiz/quiz-results';
import {
  canCheck,
  checkAnswer,
  chooseAnswer,
  correctCount,
  currentQuestion,
  isFinished,
  isLocked,
  nextQuestion,
  startSession,
  type CheckedAnswer,
  type QuizSession,
} from '@/features/quiz/session';

type Props = QuizData & {
  lessonSlug: string;
  /** The lesson page, for leaving the quiz. */
  lessonHref: string;
  /** The next published lesson of the module, offered once this one is passed. */
  nextLesson: NextLesson;
};

const LETTERS = ['A', 'B', 'C', 'D'];
const EXIT_WARNING = 'Keluar dari kuis? Jawaban kuis ini belum disimpan dan akan hilang.';

/** The grade of a finished session, counted the same way the server counts it (gradeQuiz). */
function gradeSession(session: QuizSession, lessons: QuizData['lessons'], lessonSlug: string): QuizGrade {
  const result = gradeQuiz(lessons, lessonSlug, answersFromSession(session));
  if (result.ok) return result.grade;
  // Only reachable if the generator and the grader disagree; the score still shows, from the session itself.
  const score = correctCount(session);
  return { score, total: session.questions.length, passed: isPassing(score), answers: [] };
}

const BUTTON = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-muted/60 px-4 font-medium';
const PRIMARY = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 font-semibold text-on-primary aria-disabled:opacity-50';
const OPTION =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-control border border-muted/60 px-4 py-2 has-checked:border-primary has-checked:font-semibold has-disabled:cursor-default';

/** A fresh seed per attempt, so retrying gives a different quiz; the seed is kept so a quiz can be rebuilt (Q8). */
function newSeed(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random());
}

/**
 * The quiz screen (brief §9 "Kuis dan hasil"): one question at a time, "3 dari 10", Periksa, then text and icon
 * feedback with the answer locked. Fully usable from the keyboard: native radios and a form, so Enter checks and then
 * moves on. The end shows the result and saves it (F2-03).
 */
const subscribeNothing = () => () => {};

export function QuizRunner(props: Props) {
  // The seed is random, so the quiz is only built in the browser, never while prerendering: the server snapshot
  // says "not in the browser" and the quiz mounts on the client.
  const inBrowser = useSyncExternalStore(subscribeNothing, () => true, () => false);
  return inBrowser ? <Quiz {...props} /> : <p className="text-muted">Menyiapkan soal…</p>;
}

function Quiz({ lessons, signs, spellings, lessonSlug, lessonHref, nextLesson }: Props) {
  const router = useRouter();
  const fresh = () => startSession(buildQuiz({ lessons, lessonSlug, seed: newSeed() }), performance.now());
  const [session, setSession] = useState<QuizSession | null>(fresh);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const [save, setSave] = useState<SaveState>({ kind: 'saving' });
  const savedFor = useRef<QuizSession['questions'] | null>(null);
  // Counts restarts, so the first question of a retried quiz takes focus like any later one.
  const [round, setRound] = useState(0);
  const start = () => {
    setRound((value) => value + 1);
    setSave({ kind: 'saving' });
    setSession(fresh());
  };

  const inProgress = session !== null && !isFinished(session) && session.checked.length > 0;

  // Brief §9: leaving mid-quiz asks first. Closing or reloading the tab gets the browser's own prompt; links inside
  // the site get the same question through a native confirm.
  useEffect(() => {
    if (!inProgress) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href]');
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.origin !== window.location.origin) return;
      if (!window.confirm(EXIT_WARNING)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, { capture: true });
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, { capture: true });
    };
  }, [inProgress]);

  const current = session?.current;
  const locked = session !== null && isLocked(session);
  // A new question moves focus to its heading so screen readers start there; a checked one moves it to "Lanjut".
  // The very first question of a visit leaves focus where the visitor is.
  useEffect(() => {
    if (current !== undefined && (current > 0 || round > 0)) headingRef.current?.focus();
  }, [current, round]);
  useEffect(() => {
    if (locked) nextRef.current?.focus();
  }, [locked]);

  const finished = session !== null && isFinished(session);
  const { mode } = useProgress();
  // A finished attempt is saved once; an unfinished one never is (brief §9). The save waits until the header knows
  // whether the learner is signed in, so it lands in the right place.
  useEffect(() => {
    if (!finished || session === null || mode === 'pending' || savedFor.current === session.questions) return;
    savedFor.current = session.questions;
    const questions = session.questions;
    const answers = answersFromSession(session);
    const grade = gradeSession(session, lessons, lessonSlug);
    const attempt = () => {
      setSave({ kind: 'saving' });
      void saveQuiz(lessonSlug, answers, grade).then((outcome) => {
        // A new attempt started meanwhile owns the save state now.
        if (savedFor.current !== questions) return;
        if (outcome.kind === 'saved') setSave({ kind: 'saved' });
        else setSave({ kind: 'failed', message: outcome.message, ...(outcome.canRetry ? { retry: attempt } : {}) });
      });
    };
    attempt();
  }, [finished, session, lessons, lessonSlug, mode]);

  if (session === null) return <p className="text-muted">Menyiapkan soal…</p>;

  if (isFinished(session)) {
    const grade = gradeSession(session, lessons, lessonSlug);
    return (
      <QuizResults
        {...grade}
        signs={signs}
        spellings={spellings}
        save={save}
        onRetry={start}
        lessonHref={lessonHref}
        nextLesson={nextLesson}
        headingRef={headingRef}
      />
    );
  }

  const question = currentQuestion(session)!;
  const result: CheckedAnswer | undefined = session.checked[session.current];
  const last = session.current === session.questions.length - 1;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const now = performance.now();
    setSession((value) => {
      if (value === null) return value;
      return isLocked(value) ? nextQuestion(value, now) : checkAnswer(value, now);
    });
  };

  return (
    <form onSubmit={onSubmit} className="flex max-w-2xl flex-col gap-4" aria-labelledby="soal-kuis">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="soal-kuis" ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
          Soal {session.current + 1} dari {session.questions.length}
        </h2>
        <button
          type="button"
          onClick={() => {
            // A client-side navigation, so the browser's own leave-page prompt does not follow this one.
            if (session.checked.length === 0 || window.confirm(EXIT_WARNING)) router.push(lessonHref);
          }}
          className={BUTTON}
        >
          Keluar
        </button>
      </div>

      {/* key: a new question starts with a fresh player and empty inputs. */}
      {question.kind === 'fingerspell' ? (
        <FingerspellView
          key={session.current}
          question={question}
          signs={signs}
          spelling={spellings[question.word] ?? []}
          session={session}
          setSession={setSession}
        />
      ) : (
        <SignQuestionView key={session.current} question={question} signs={signs} session={session} setSession={setSession} />
      )}

      {/* Always mounted, so screen readers announce the feedback when it appears. */}
      <div aria-live="polite">{result && <Feedback correct={result.correct} correctAnswer={correctAnswerText(question, signs)} />}</div>

      <div className="flex flex-wrap items-center gap-3">
        {result ? (
          <button ref={nextRef} type="submit" className={PRIMARY}>
            {last ? 'Lihat hasil' : 'Soal berikutnya'}
          </button>
        ) : (
          // aria-disabled keeps the button in the tab order; the form ignores a submit without an answer.
          <button type="submit" aria-disabled={!canCheck(session)} className={PRIMARY}>
            Periksa
          </button>
        )}
        {!result && !canCheck(session) && <p className="text-sm text-muted">Pilih atau ketik jawaban dulu.</p>}
      </div>
    </form>
  );
}

type ViewProps<Q> = {
  question: Q;
  signs: Record<string, QuizSign>;
  session: QuizSession;
  setSession: (update: (session: QuizSession | null) => QuizSession | null) => void;
};

function SignQuestionView({ question, signs, session, setSession }: ViewProps<SignQuestion>) {
  const locked = isLocked(session);
  // The draft stays after checking, so it also shows the locked answer.
  const chosen = session.draft?.kind === 'choice' ? session.draft.index : undefined;
  const choose = (index: number) => setSession((value) => (value === null ? value : chooseAnswer(value, { kind: 'choice', index })));
  const target = signs[question.sign];

  if (question.kind === 'guess_meaning') {
    return (
      <>
        <p className="text-lg">Apa arti isyarat ini?</p>
        {target && <SignPlayer sign={target} label="soal" />}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">Pilih arti</legend>
          {question.options.map((slug, index) => (
            <label key={slug} className={OPTION}>
              <input
                type="radio"
                name="jawaban"
                checked={chosen === index}
                disabled={locked}
                onChange={() => choose(index)}
                className="size-5 accent-primary"
              />
              {signs[slug]?.gloss ?? slug}
            </label>
          ))}
        </fieldset>
      </>
    );
  }

  // pick_sign: one player with four choices (brief §12). Choosing a letter plays that choice, so there is never more
  // than one YouTube player on screen.
  const shown = chosen === undefined ? undefined : signs[question.options[chosen]!];
  return (
    <>
      <p className="text-lg">
        Mana isyarat untuk <strong>{target?.gloss}</strong>?
      </p>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Pilih isyarat A, B, C, atau D untuk memutarnya</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {question.options.map((slug, index) => (
            <label key={slug} className={`${OPTION} justify-center`}>
              <input
                type="radio"
                name="jawaban"
                checked={chosen === index}
                disabled={locked}
                onChange={() => choose(index)}
                className="size-5 accent-primary"
              />
              Isyarat {LETTERS[index]}
            </label>
          ))}
        </div>
      </fieldset>
      {shown ? (
        <SignPlayer sign={shown} label={`pilihan ${LETTERS[chosen!]}`} />
      ) : (
        <p className="text-muted">Belum ada pilihan yang diputar.</p>
      )}
    </>
  );
}

function FingerspellView({ signs, spelling, session, setSession }: ViewProps<FingerspellQuestion> & { spelling: string[] }) {
  const locked = isLocked(session);
  const value = session.draft?.kind === 'text' ? session.draft.value : '';
  const clips = sequenceOf(spelling.map((slug) => signs[slug]?.video).filter((video) => video !== undefined));

  return (
    <>
      <p className="text-lg">Kata apa yang dieja? Hurufnya diputar berurutan.</p>
      {clips ? <SequencePlayer clips={clips} label="ejaan" /> : <p>Video ejaan ini belum bisa diputar.</p>}
      <label className="flex max-w-sm flex-col gap-1">
        <span className="font-medium">Jawaban</span>
        <input
          type="text"
          value={value}
          readOnly={locked}
          onChange={(event) =>
            setSession((current) => (current === null ? current : chooseAnswer(current, { kind: 'text', value: event.target.value })))
          }
          maxLength={40}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="min-h-11 rounded-control border border-muted/60 bg-surface px-3 uppercase read-only:opacity-70"
        />
      </label>
    </>
  );
}

function correctAnswerText(question: SignQuestion | FingerspellQuestion, signs: Record<string, QuizSign>): string {
  if (question.kind === 'fingerspell') return question.word;
  if (question.kind === 'pick_sign') return `isyarat ${LETTERS[question.answerIndex]}`;
  return signs[question.sign]?.gloss ?? question.sign;
}

export function Feedback({ correct, correctAnswer }: { correct: boolean; correctAnswer: string }) {
  // The icon and the words carry the outcome together, never color alone (brief §10).
  return (
    <p className={`flex items-center gap-2 font-semibold ${correct ? 'text-success' : 'text-danger'}`}>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-5 shrink-0 fill-current">
        <path
          fillRule="evenodd"
          d={
            correct
              ? 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm3 4.2-1-1-3 3.1-1.4-1.4-1 1 2.4 2.4 4-4.1Z'
              : 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM5.6 4.6l-1 1L7 8l-2.4 2.4 1 1L8 9l2.4 2.4 1-1L9 8l2.4-2.4-1-1L8 7 5.6 4.6Z'
          }
        />
      </svg>
      {correct ? 'Benar.' : `Salah. Jawaban yang benar: ${correctAnswer}.`}
    </p>
  );
}
