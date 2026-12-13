'use client';

import { recordQuiz } from '@/features/progress/guest-progress';
import { updateProgress } from '@/features/progress/progress-store';
import type { QuizGrade } from '@/features/quiz/grading';
import { DEFAULT_TIMEZONE, todayIn } from '@/features/review/schedule';

export type SaveOutcome = { kind: 'saved'; grade: QuizGrade } | { kind: 'failed'; grade: QuizGrade; message: string };

/** Saves a guest's graded quiz in this browser (brief §12). Guests have no profile, so dates use the default zone. */
export function saveGuestQuiz(lessonSlug: string, grade: QuizGrade, now = new Date()): SaveOutcome {
  const saved = updateProgress((progress) => recordQuiz(progress, lessonSlug, grade, now, todayIn(DEFAULT_TIMEZONE, now)));
  return saved ? { kind: 'saved', grade } : { kind: 'failed', grade, message: 'Browser ini menolak penyimpanan, jadi hasil kuis tidak tersimpan.' };
}
