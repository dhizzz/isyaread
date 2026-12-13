import { slugSchema } from '@isyaread/content';
import { z } from 'zod';
import type { ContentIndex } from '@/features/account/content-index';
import type { AccountSnapshot, AccountStore, GuestRows } from '@/features/account/store';
import { reviewItems, toProgress, type GuestProgress } from '@/features/progress/guest-progress';
import { QUIZ_LENGTH } from '@/features/quiz/generator';
import { gradeQuiz, type QuizGrade } from '@/features/quiz/grading';
import { addDays, afterReview, dueQueue, nextDueDate, todayIn, type ReviewItem } from '@/features/review/schedule';

/**
 * The account side of brief §17 "Server action", without Next.js: each function takes the store, the user id from
 * verified claims, and raw input from the client, validates the input with Zod, checks slugs against content, and
 * answers with a typed result or an error code. actions.ts wraps these as Server Actions.
 */

export type ActionError =
  | 'not_configured'
  | 'not_signed_in'
  | 'invalid_input'
  | 'unknown_lesson'
  | 'unknown_sign'
  | 'invalid_quiz'
  | 'not_in_queue'
  | 'wrong_confirmation'
  | 'server_error';

export type Result<T> = ({ ok: true } & T) | { ok: false; error: ActionError };

export type Deps = { store: AccountStore; content: ContentIndex; userId: string; now: Date };

/** The words to type before an account is deleted (deleteMyAccount). */
export const DELETE_CONFIRMATION = 'HAPUS AKUN';

const fail = (error: ActionError): { ok: false; error: ActionError } => ({ ok: false, error });

async function guarded<T>(run: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await run();
  } catch (error) {
    console.error('Account action failed', error instanceof Error ? error.message : error);
    return fail('server_error');
  }
}

const answerSchema = z.object({
  questionType: z.enum(['guess_meaning', 'pick_sign', 'fingerspell']),
  promptKey: z.string().min(1).max(64),
  answerValue: z.string().max(64),
  responseMs: z.int().min(0).max(3_600_000),
});

const quizInput = z.object({ lessonSlug: slugSchema, answers: z.array(answerSchema).length(QUIZ_LENGTH) });

/** submitQuiz: the server grades (the client's score is never sent), then saves the attempt, progress, and queue. */
export async function submitQuiz(deps: Deps, input: unknown): Promise<Result<{ grade: QuizGrade; snapshot: AccountSnapshot }>> {
  const parsed = quizInput.safeParse(input);
  if (!parsed.success) return fail('invalid_input');
  const { lessonSlug, answers } = parsed.data;
  const lessons = deps.content.quizLessons(lessonSlug);
  if (!lessons) return fail('unknown_lesson');
  const graded = gradeQuiz(lessons, lessonSlug, answers);
  if (!graded.ok) return fail('invalid_quiz');
  const { grade } = graded;

  return guarded(async () => {
    const { timezone } = await deps.store.snapshot(deps.userId);
    const wrongSigns = [...new Set(grade.answers.filter((answer) => answer.questionType !== 'fingerspell' && !answer.isCorrect).map((answer) => answer.promptKey))];
    await deps.store.saveQuizAttempt(deps.userId, {
      lessonSlug,
      score: grade.score,
      total: grade.total,
      passed: grade.passed,
      answers: grade.answers,
      wrongSigns,
      dueOn: addDays(todayIn(timezone, deps.now), 1),
    });
    return { ok: true, grade, snapshot: await deps.store.snapshot(deps.userId) };
  });
}

/** Everything the pages show for this account. */
export async function getMyProgress(deps: Deps): Promise<Result<{ snapshot: AccountSnapshot }>> {
  return guarded(async () => ({ ok: true, snapshot: await deps.store.snapshot(deps.userId) }));
}

const lessonInput = z.object({ lessonSlug: slugSchema });

/** Opening a lesson page puts it in progress, once (brief §12 "Status pelajaran"). */
export async function markLessonOpened(deps: Deps, input: unknown): Promise<Result<{ snapshot: AccountSnapshot }>> {
  const parsed = lessonInput.safeParse(input);
  if (!parsed.success) return fail('invalid_input');
  if (!deps.content.isLesson(parsed.data.lessonSlug)) return fail('unknown_lesson');
  return guarded(async () => {
    await deps.store.openLesson(deps.userId, parsed.data.lessonSlug);
    return { ok: true, snapshot: await deps.store.snapshot(deps.userId) };
  });
}

const markInput = z.object({ signSlug: slugSchema, understood: z.boolean() });

/** markSignUnderstood: sets or clears the "Sudah paham" mark. */
export async function markSignUnderstood(deps: Deps, input: unknown): Promise<Result<{ snapshot: AccountSnapshot }>> {
  const parsed = markInput.safeParse(input);
  if (!parsed.success) return fail('invalid_input');
  if (!deps.content.isSign(parsed.data.signSlug)) return fail('unknown_sign');
  return guarded(async () => {
    await deps.store.setSignMark(deps.userId, parsed.data.signSlug, parsed.data.understood);
    return { ok: true, snapshot: await deps.store.snapshot(deps.userId) };
  });
}

export type ReviewQueue = { today: string; queue: ReviewItem[]; nextDue: string | null };

export function queueOf(progress: GuestProgress, timezone: string, now: Date): ReviewQueue {
  const items = reviewItems(progress);
  const today = todayIn(timezone, now);
  return { today, queue: dueQueue(items, today), nextDue: nextDueDate(items, today) };
}

/** getReviewQueue: at most 20 due signs, by the profile's time zone (brief §17). */
export async function getReviewQueue(deps: Deps): Promise<Result<ReviewQueue>> {
  return guarded(async () => {
    const { progress, timezone } = await deps.store.snapshot(deps.userId);
    return { ok: true, ...queueOf(progress, timezone, deps.now) };
  });
}

const reviewInput = z.object({ promptKey: slugSchema, answerValue: slugSchema });

/** submitReview: grades one review answer and moves the sign up a stage or back to stage 0 (brief §12). */
export async function submitReview(deps: Deps, input: unknown): Promise<Result<{ correct: boolean; item: ReviewItem; snapshot: AccountSnapshot }>> {
  const parsed = reviewInput.safeParse(input);
  if (!parsed.success) return fail('invalid_input');
  const { promptKey, answerValue } = parsed.data;
  if (!deps.content.isSign(promptKey) || !deps.content.isSign(answerValue)) return fail('unknown_sign');
  return guarded(async () => {
    const { progress, timezone } = await deps.store.snapshot(deps.userId);
    const current = reviewItems(progress).find((item) => item.signSlug === promptKey);
    if (!current || current.doneAt !== null) return fail('not_in_queue');
    const correct = answerValue === promptKey;
    const item = afterReview(current, correct, todayIn(timezone, deps.now), deps.now);
    if (item !== current) await deps.store.saveReviewItem(deps.userId, item);
    return { ok: true, correct, item, snapshot: await deps.store.snapshot(deps.userId) };
  });
}

const mergeInput = z.object({ mergeId: z.uuid(), progress: z.unknown() });

/**
 * Guest progress as rows to merge, keeping only lessons and signs that exist in content. Quiz history and sign
 * stats stay out: the server did not grade those quizzes (U42).
 */
export function guestRows(progress: GuestProgress, content: ContentIndex): GuestRows {
  return {
    lessons: Object.entries(progress.lessons)
      .filter(([slug]) => content.isLesson(slug))
      .map(([slug, lesson]) => ({ lesson_slug: slug, status: lesson.status, best_score: lesson.bestScore ?? null, updated_at: lesson.updatedAt })),
    marks: Object.entries(progress.signs)
      .filter(([slug]) => content.isSign(slug))
      .map(([slug, mark]) => ({ sign_slug: slug, understood_at: mark.understoodAt })),
    reviews: reviewItems(progress)
      .filter((item) => content.isSign(item.signSlug))
      .map((item) => ({ sign_slug: item.signSlug, stage: item.stage, due_on: item.dueOn, done_at: item.doneAt })),
  };
}

/** mergeGuestProgress: merges this browser's guest progress once per merge id (brief §12). */
export async function mergeGuestProgress(deps: Deps, input: unknown): Promise<Result<{ merged: boolean; snapshot: AccountSnapshot }>> {
  const parsed = mergeInput.safeParse(input);
  if (!parsed.success) return fail('invalid_input');
  const progress = toProgress(parsed.data.progress);
  if (!progress) return fail('invalid_input');
  return guarded(async () => {
    const merged = await deps.store.mergeGuest(deps.userId, parsed.data.mergeId, guestRows(progress, deps.content));
    return { ok: true, merged, snapshot: await deps.store.snapshot(deps.userId) };
  });
}

/** exportMyData: every row of this account as JSON (brief §18 promise 4). */
export async function exportMyData(deps: Deps): Promise<Result<{ data: unknown }>> {
  return guarded(async () => ({ ok: true, data: await deps.store.exportData(deps.userId) }));
}

const deleteInput = z.object({ confirmation: z.string() });

/** deleteMyAccount: after the typed confirmation, deletes the account; its rows go with it. */
export async function deleteMyAccount(deps: Deps, input: unknown): Promise<Result<object>> {
  const parsed = deleteInput.safeParse(input);
  if (!parsed.success) return fail('invalid_input');
  if (parsed.data.confirmation.trim() !== DELETE_CONFIRMATION) return fail('wrong_confirmation');
  return guarded(async () => {
    await deps.store.deleteUser(deps.userId);
    return { ok: true };
  });
}
