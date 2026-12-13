'use client';

import * as actions from '@/features/account/actions';
import { getMode, setSnapshot } from '@/features/progress/account-store';
import { markLessonOpened, recordQuiz, reviewItems, setUnderstood, withReviewItems } from '@/features/progress/guest-progress';
import { updateProgress } from '@/features/progress/progress-store';
import type { QuizGrade, SubmittedAnswer } from '@/features/quiz/grading';
import { afterReview, DEFAULT_TIMEZONE, todayIn } from '@/features/review/schedule';

/**
 * Every progress write goes through here and lands in the right place: the browser for guests, the server for an
 * account (U42). Writes wait for the session to be read; callers skip them while the mode is `pending`.
 */

export const LOCAL_SAVE_FAILED = 'browser';
export const ACCOUNT_SAVE_FAILED = 'account';
export type WriteFailure = typeof LOCAL_SAVE_FAILED | typeof ACCOUNT_SAVE_FAILED;

/** Puts a lesson in progress when its page opens (brief, lesson statuses). */
export async function openLesson(lessonSlug: string, now = new Date()): Promise<void> {
  if (getMode().kind === 'account') {
    const result = await actions.markLessonOpened({ lessonSlug });
    if (result.ok) setSnapshot(result.snapshot);
    return;
  }
  updateProgress((stored) => markLessonOpened(stored, lessonSlug, now));
}

/** Sets or clears "Sudah paham". The account copy changes at once and goes back if the server refuses. */
export async function markUnderstood(signSlug: string, understood: boolean, now = new Date()): Promise<WriteFailure | null> {
  const mode = getMode();
  if (mode.kind !== 'account') {
    return updateProgress((stored) => setUnderstood(stored, signSlug, understood, now)) ? null : LOCAL_SAVE_FAILED;
  }
  const before = mode.snapshot;
  if (before) setSnapshot({ ...before, progress: setUnderstood(before.progress, signSlug, understood, now) });
  const result = await actions.markSignUnderstood({ signSlug, understood });
  if (result.ok) {
    setSnapshot(result.snapshot);
    return null;
  }
  if (before) setSnapshot(before);
  return ACCOUNT_SAVE_FAILED;
}

export type QuizSave = { kind: 'saved' } | { kind: 'failed'; message: string; canRetry: boolean };

/** Saves a finished quiz. For an account the server grades the answers again and keeps its own grade. */
export async function saveQuiz(lessonSlug: string, answers: SubmittedAnswer[], grade: QuizGrade, now = new Date()): Promise<QuizSave> {
  if (getMode().kind !== 'account') {
    // Guests have no profile, so their dates use the default zone.
    const saved = updateProgress((progress) => recordQuiz(progress, lessonSlug, grade, now, todayIn(DEFAULT_TIMEZONE, now)));
    return saved ? { kind: 'saved' } : { kind: 'failed', message: 'Browser ini menolak penyimpanan, jadi hasil kuis tidak tersimpan.', canRetry: false };
  }
  try {
    const result = await actions.submitQuiz({ lessonSlug, answers });
    if (result.ok) {
      setSnapshot(result.snapshot);
      return { kind: 'saved' };
    }
  } catch {
    // A network failure lands here too; the learner can try again.
  }
  return { kind: 'failed', message: 'Hasil kuis belum tersimpan ke akun kamu.', canRetry: true };
}

export type ReviewSave = { kind: 'saved' } | { kind: 'failed'; message: string };

/**
 * Saves one review answer (F2-05). For an account the server checks the answer and moves the sign itself; for a
 * guest the same schedule runs here, in the default zone.
 */
export async function saveReview(signSlug: string, answerValue: string, now = new Date()): Promise<ReviewSave> {
  if (getMode().kind !== 'account') {
    const saved = updateProgress((progress) => {
      const item = reviewItems(progress).find((candidate) => candidate.signSlug === signSlug);
      if (!item) return progress;
      const next = afterReview(item, answerValue === signSlug, todayIn(DEFAULT_TIMEZONE, now), now);
      return next === item ? progress : withReviewItems(progress, [next]);
    });
    return saved ? { kind: 'saved' } : { kind: 'failed', message: 'Browser ini menolak penyimpanan, jadi jawaban ini tidak tersimpan.' };
  }
  try {
    const result = await actions.submitReview({ promptKey: signSlug, answerValue });
    if (result.ok) {
      setSnapshot(result.snapshot);
      return { kind: 'saved' };
    }
  } catch {
    // A network failure lands here too.
  }
  return { kind: 'failed', message: 'Jawaban ini belum tersimpan ke akun kamu.' };
}
