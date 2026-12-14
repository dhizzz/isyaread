import { slugSchema } from '@isyaread/content';
import { z } from 'zod';
import type { QuizGrade } from '@/features/quiz/grading';
import { afterQuiz, isDate, type ReviewItem } from '@/features/review/schedule';

// Guest progress (brief "Progress tamu dan penggabungan", US-04, US-11). The shape follows the account tables
// lesson_progress (status in_progress or passed, best_score), sign_marks (understood_at) and review_items, so the
// merge at login maps each entry to one row. The same shape holds a signed-in learner's progress as the server sends
// it, so every page reads one kind of progress. Pure functions only; the browser side is in progress-store.ts.

const timestamp = z.iso.datetime();
const date = z.string().refine(isDate);

/** Quizzes kept in the history (brief "Ringkasan progress"). */
export const HISTORY_LIMIT = 20;

const quizRecord = z.object({
  lessonSlug: slugSchema,
  score: z.int().min(0).max(10),
  total: z.int().min(1).max(10),
  passed: z.boolean(),
  createdAt: timestamp,
});

// Keys must look like content slugs. Besides catching hand-edited data, this keeps keys such as "__proto__" out.
// Fields added in phase 2 default to empty, so progress stored in phase 1 still reads.
const progressSchema = z.object({
  lessons: z.record(
    slugSchema,
    z.object({ status: z.enum(['in_progress', 'passed']), updatedAt: timestamp, bestScore: z.int().min(0).max(10).optional() }),
  ),
  signs: z.record(slugSchema, z.object({ understoodAt: timestamp })),
  reviews: z
    .record(slugSchema, z.object({ stage: z.union([z.literal(0), z.literal(1), z.literal(2)]), dueOn: date, doneAt: timestamp.nullable() }))
    .default({}),
  /** Answers per sign in quizzes, for the weakest signs (brief "Ringkasan progress"). */
  signStats: z.record(slugSchema, z.object({ attempts: z.int().min(0), wrong: z.int().min(0) })).default({}),
  /** Newest last. */
  quizzes: z.array(quizRecord).max(HISTORY_LIMIT).default([]),
  /** Names this guest data at the login merge, so the server merges it once (brief §12). */
  mergeId: z.uuid().optional(),
});

export type GuestProgress = z.infer<typeof progressSchema>;
export type LessonProgress = GuestProgress['lessons'][string];
export type QuizRecord = z.infer<typeof quizRecord>;

export function emptyProgress(): GuestProgress {
  return { lessons: {}, signs: {}, reviews: {}, signStats: {}, quizzes: [] };
}

export function isEmptyProgress(progress: GuestProgress): boolean {
  return (
    Object.keys(progress.lessons).length === 0 &&
    Object.keys(progress.signs).length === 0 &&
    Object.keys(progress.reviews).length === 0 &&
    Object.keys(progress.signStats).length === 0 &&
    progress.quizzes.length === 0
  );
}

/**
 * Stored text as progress. Missing, unreadable, or invalid data counts as no progress, so a damaged entry cannot
 * break a page; the next change then replaces it.
 */
export function parseProgress(raw: string | null): GuestProgress {
  if (raw === null) return emptyProgress();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyProgress();
  }
  return toProgress(data) ?? emptyProgress();
}

/** Progress from already parsed data, such as the server's snapshot, or null when it does not fit. */
export function toProgress(data: unknown): GuestProgress | null {
  const result = progressSchema.safeParse(data);
  return result.success ? result.data : null;
}

export function lessonProgress(progress: GuestProgress, lessonSlug: string): LessonProgress | undefined {
  return Object.hasOwn(progress.lessons, lessonSlug) ? progress.lessons[lessonSlug] : undefined;
}

/** A lesson counts as in progress once opened (brief, lesson statuses). A passed lesson never drops back. */
export function markLessonOpened(progress: GuestProgress, lessonSlug: string, now: Date): GuestProgress {
  if (lessonProgress(progress, lessonSlug)) return progress;
  return {
    ...progress,
    lessons: { ...progress.lessons, [lessonSlug]: { status: 'in_progress', updatedAt: now.toISOString() } },
  };
}

export function isUnderstood(progress: GuestProgress, signSlug: string): boolean {
  return Object.hasOwn(progress.signs, signSlug);
}

/** Sets or clears the "Sudah paham" mark. Returns the same object when nothing changes. */
export function setUnderstood(progress: GuestProgress, signSlug: string, understood: boolean, now: Date): GuestProgress {
  if (isUnderstood(progress, signSlug) === understood) return progress;
  if (understood) {
    return { ...progress, signs: { ...progress.signs, [signSlug]: { understoodAt: now.toISOString() } } };
  }
  const signs = { ...progress.signs };
  delete signs[signSlug];
  return { ...progress, signs };
}

export function understoodCount(progress: GuestProgress, signSlugs: readonly string[]): number {
  return signSlugs.filter((slug) => isUnderstood(progress, slug)).length;
}

export function reviewItems(progress: GuestProgress): ReviewItem[] {
  return Object.entries(progress.reviews).map(([signSlug, item]) => ({ signSlug, ...item }));
}

export function withReviewItems(progress: GuestProgress, items: readonly ReviewItem[]): GuestProgress {
  const reviews: GuestProgress['reviews'] = { ...progress.reviews };
  for (const { signSlug, ...item } of items) reviews[signSlug] = item;
  return { ...progress, reviews };
}

/**
 * A finished quiz (brief §12): the lesson passes at 8 and never drops back, the best score is kept, the quiz joins
 * the history, each sign answer counts toward that sign's mistakes, and wrongly answered signs go into the review
 * queue. Spelled words count for the score only.
 */
export function recordQuiz(progress: GuestProgress, lessonSlug: string, grade: QuizGrade, now: Date, today: string): GuestProgress {
  const previous = lessonProgress(progress, lessonSlug);
  const passed = grade.passed || previous?.status === 'passed';
  const bestScore = Math.max(grade.score, previous?.bestScore ?? 0);
  const lessons = {
    ...progress.lessons,
    [lessonSlug]: { status: passed ? ('passed' as const) : ('in_progress' as const), updatedAt: now.toISOString(), bestScore },
  };

  const signStats = { ...progress.signStats };
  const wrongSigns: string[] = [];
  for (const answer of grade.answers) {
    if (answer.questionType === 'fingerspell') continue;
    const stats = Object.hasOwn(signStats, answer.promptKey) ? signStats[answer.promptKey]! : { attempts: 0, wrong: 0 };
    signStats[answer.promptKey] = { attempts: stats.attempts + 1, wrong: stats.wrong + (answer.isCorrect ? 0 : 1) };
    if (!answer.isCorrect) wrongSigns.push(answer.promptKey);
  }

  const record: QuizRecord = { lessonSlug, score: grade.score, total: grade.total, passed: grade.passed, createdAt: now.toISOString() };
  const quizzes = [...progress.quizzes, record].slice(-HISTORY_LIMIT);
  const updated = { ...progress, lessons, signStats, quizzes };
  return withReviewItems(updated, afterQuiz(reviewItems(progress), wrongSigns, today));
}
