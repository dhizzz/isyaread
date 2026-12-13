import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { toProgress, type GuestProgress } from '@/features/progress/guest-progress';
import type { GradedAnswer } from '@/features/quiz/grading';
import { DEFAULT_TIMEZONE, type ReviewItem } from '@/features/review/schedule';

/** A signed-in learner's progress, in the browser's progress shape, with the zone their dates are counted in. */
export type AccountSnapshot = { progress: GuestProgress; timezone: string };

export type QuizAttempt = {
  lessonSlug: string;
  score: number;
  total: number;
  passed: boolean;
  answers: readonly GradedAnswer[];
  /** Signs answered wrong, for the review queue. */
  wrongSigns: readonly string[];
  /** Tomorrow in the learner's zone. */
  dueOn: string;
};

/** Guest rows to merge at login, already checked against content. */
export type GuestRows = {
  lessons: { lesson_slug: string; status: 'in_progress' | 'passed'; best_score: number | null; updated_at: string }[];
  marks: { sign_slug: string; understood_at: string }[];
  reviews: { sign_slug: string; stage: number; due_on: string; done_at: string | null }[];
};

/**
 * Account storage, one method per server function of migration create_progress. Every method takes the user id,
 * which callers read from verified claims and never from the client. Methods throw when the database fails.
 */
export interface AccountStore {
  snapshot(userId: string): Promise<AccountSnapshot>;
  saveQuizAttempt(userId: string, attempt: QuizAttempt): Promise<void>;
  openLesson(userId: string, lessonSlug: string): Promise<void>;
  setSignMark(userId: string, signSlug: string, understood: boolean): Promise<void>;
  saveReviewItem(userId: string, item: ReviewItem): Promise<void>;
  mergeGuest(userId: string, mergeId: string, rows: GuestRows): Promise<boolean>;
  exportData(userId: string): Promise<unknown>;
  deleteUser(userId: string): Promise<void>;
}

const TIME_KEYS = new Set(['updatedAt', 'understoodAt', 'createdAt', 'doneAt']);

/** Postgres writes times with an offset and microseconds; the progress shape keeps ISO times in UTC. */
function normalizeTimes(value: unknown, key = ''): unknown {
  if (typeof value === 'string' && TIME_KEYS.has(key)) {
    const time = new Date(value);
    return Number.isNaN(time.getTime()) ? value : time.toISOString();
  }
  if (Array.isArray(value)) return value.map((item) => normalizeTimes(item));
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, normalizeTimes(item, name)]));
  }
  return value;
}

const snapshotSchema = z.object({ timezone: z.string() }).loose();

/** The snapshot function's result as progress. Anything that does not fit is a server error, never empty progress. */
export function snapshotFromServer(data: unknown): AccountSnapshot {
  const normalized = normalizeTimes(data);
  const { timezone } = snapshotSchema.parse(normalized);
  const progress = toProgress(normalized);
  if (!progress) throw new Error('Progress snapshot does not match the progress shape');
  return { progress, timezone: timezone || DEFAULT_TIMEZONE };
}

async function call<T>(client: SupabaseClient, name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.rpc(name, args);
  if (error) throw new Error(`${name} failed: ${error.message}`);
  return data as T;
}

export function supabaseStore(client: SupabaseClient): AccountStore {
  return {
    async snapshot(userId) {
      return snapshotFromServer(await call(client, 'progress_snapshot', { p_user_id: userId }));
    },
    async saveQuizAttempt(userId, attempt) {
      await call(client, 'save_quiz_attempt', {
        p_user_id: userId,
        p_lesson_slug: attempt.lessonSlug,
        p_score: attempt.score,
        p_total: attempt.total,
        p_passed: attempt.passed,
        p_answers: attempt.answers.map((answer) => ({
          question_type: answer.questionType,
          prompt_key: answer.promptKey,
          answer_value: answer.answerValue,
          is_correct: answer.isCorrect,
          response_ms: answer.responseMs,
        })),
        p_wrong_signs: attempt.wrongSigns,
        p_due_on: attempt.dueOn,
      });
    },
    async openLesson(userId, lessonSlug) {
      await call(client, 'open_lesson', { p_user_id: userId, p_lesson_slug: lessonSlug });
    },
    async setSignMark(userId, signSlug, understood) {
      await call(client, 'set_sign_mark', { p_user_id: userId, p_sign_slug: signSlug, p_understood: understood });
    },
    async saveReviewItem(userId, item) {
      await call(client, 'save_review_item', {
        p_user_id: userId,
        p_sign_slug: item.signSlug,
        p_stage: item.stage,
        p_due_on: item.dueOn,
        p_done_at: item.doneAt,
      });
    },
    async mergeGuest(userId, mergeId, rows) {
      return call<boolean>(client, 'merge_guest_progress', {
        p_user_id: userId,
        p_merge_id: mergeId,
        p_lessons: rows.lessons,
        p_marks: rows.marks,
        p_reviews: rows.reviews,
      });
    },
    async exportData(userId) {
      return call(client, 'export_my_data', { p_user_id: userId });
    },
    async deleteUser(userId) {
      // Deleting the auth user removes every row above through `on delete cascade` (brief §17).
      const { error } = await client.auth.admin.deleteUser(userId);
      if (error) throw new Error(`deleteUser failed: ${error.message}`);
    },
  };
}
