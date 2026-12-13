// @vitest-environment node
import type { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';
import { DELETE_CONFIRMATION } from '@/features/account/constants';
import type { ContentIndex } from '@/features/account/content-index';
import * as service from '@/features/account/service';
import { supabaseStore } from '@/features/account/store';
import { emptyProgress, type GuestProgress } from '@/features/progress/guest-progress';
import { buildQuiz, type Question, type QuizLesson } from '@/features/quiz/generator';
import type { SubmittedAnswer } from '@/features/quiz/grading';
import { pgliteClient } from './rpc-client';
import { addUser, migratedDatabase } from './supabase-db';

const lesson = (slug: string, signs: string[], extra: Partial<QuizLesson> = {}): QuizLesson => ({ slug, kind: 'lesson', signs, words: [], ...extra });
const LESSONS: QuizLesson[] = [lesson('l1', ['a', 'b', 'c', 'd', 'e'], { words: ['ADA'] }), lesson('l2', ['f', 'g', 'h', 'i', 'j'])];
const SIGNS = new Set(LESSONS.flatMap((item) => item.signs));
const content: ContentIndex = {
  quizLessons: (slug) => (LESSONS.some((item) => item.slug === slug) ? LESSONS : null),
  isLesson: (slug) => LESSONS.some((item) => item.slug === slug),
  isSign: (slug) => SIGNS.has(slug),
};

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';
// 2026-12-13 20:00 in Jakarta, 13:00 UTC.
const NOW = new Date('2026-12-13T13:00:00Z');

function answersFor(quiz: Question[], wrongFirst: number): SubmittedAnswer[] {
  return quiz.map((question, index) => {
    const right = index >= wrongFirst;
    if (question.kind === 'fingerspell') {
      return { questionType: 'fingerspell', promptKey: question.word, answerValue: right ? question.word : 'X', responseMs: 900 };
    }
    const pick = right ? question.answerIndex : (question.answerIndex + 1) % question.options.length;
    return { questionType: question.kind, promptKey: question.sign, answerValue: question.options[pick]!, responseMs: 900 };
  });
}

let db: PGlite;
const deps = (userId: string, now = NOW): service.Deps => ({ store: supabaseStore(pgliteClient(db)), content, userId, now });

beforeEach(async () => {
  db = await migratedDatabase();
  await addUser(db, ALICE, 'Alice');
  await addUser(db, BOB, 'Bob');
});

describe('submitQuiz', () => {
  it('grades on the server, saves the attempt, and puts wrong signs in the queue for tomorrow', async () => {
    const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: 'l1', seed: 's1' });
    const result = await service.submitQuiz(deps(ALICE), { lessonSlug: 'l1', answers: answersFor(quiz, 3) });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.grade).toMatchObject({ score: 7, total: 10, passed: false });
    const { progress } = result.snapshot;
    expect(progress.lessons.l1).toMatchObject({ status: 'in_progress', bestScore: 7 });
    expect(progress.quizzes).toHaveLength(1);
    expect(progress.quizzes[0]).toMatchObject({ lessonSlug: 'l1', score: 7, total: 10, passed: false });
    const wrong = result.grade.answers.filter((answer) => !answer.isCorrect && answer.questionType !== 'fingerspell').map((answer) => answer.promptKey);
    for (const sign of wrong) expect(progress.reviews[sign]).toEqual({ stage: 0, dueOn: '2026-12-14', doneAt: null });
  });

  it('keeps a pass and the best score when a later attempt is worse', async () => {
    const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: 'l1', seed: 's2' });
    await service.submitQuiz(deps(ALICE), { lessonSlug: 'l1', answers: answersFor(quiz, 0) });
    const later = await service.submitQuiz(deps(ALICE), { lessonSlug: 'l1', answers: answersFor(quiz, 6) });
    expect(later.ok && later.snapshot.progress.lessons.l1).toMatchObject({ status: 'passed', bestScore: 10 });
  });

  it('refuses unknown lessons, bad input and answers that do not form a quiz', async () => {
    expect(await service.submitQuiz(deps(ALICE), { lessonSlug: 'zz', answers: [] })).toEqual({ ok: false, error: 'invalid_input' });
    const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: 'l1', seed: 's3' });
    expect(await service.submitQuiz(deps(ALICE), { lessonSlug: 'nope', answers: answersFor(quiz, 0) })).toEqual({ ok: false, error: 'unknown_lesson' });
    const cheat = Array.from({ length: 10 }, () => ({ questionType: 'guess_meaning', promptKey: 'a', answerValue: 'a', responseMs: 1 }));
    expect(await service.submitQuiz(deps(ALICE), { lessonSlug: 'l2', answers: cheat })).toEqual({ ok: false, error: 'invalid_quiz' });
    expect(await service.submitQuiz(deps(ALICE), { lessonSlug: 'l1', answers: answersFor(quiz, 0), userId: BOB, score: 10 })).toMatchObject({ ok: true });
    const bob = await service.getMyProgress(deps(BOB));
    expect(bob.ok && bob.snapshot.progress.quizzes).toEqual([]);
  });
});

describe('marks and lessons', () => {
  it('opens a lesson once and never moves a passed lesson back', async () => {
    await service.markLessonOpened(deps(ALICE), { lessonSlug: 'l2' });
    const opened = await service.markLessonOpened(deps(ALICE), { lessonSlug: 'l2' });
    expect(opened.ok && opened.snapshot.progress.lessons.l2?.status).toBe('in_progress');
    expect(await service.markLessonOpened(deps(ALICE), { lessonSlug: 'other' })).toEqual({ ok: false, error: 'unknown_lesson' });
  });

  it('sets and clears the understood mark for known signs only', async () => {
    const set = await service.markSignUnderstood(deps(ALICE), { signSlug: 'a', understood: true });
    expect(set.ok && set.snapshot.progress.signs.a).toBeDefined();
    const cleared = await service.markSignUnderstood(deps(ALICE), { signSlug: 'a', understood: false });
    expect(cleared.ok && cleared.snapshot.progress.signs.a).toBeUndefined();
    expect(await service.markSignUnderstood(deps(ALICE), { signSlug: 'zz', understood: true })).toEqual({ ok: false, error: 'unknown_sign' });
  });
});

describe('review', () => {
  async function failSignA() {
    // A quiz with every sign question wrong puts its signs in the queue.
    const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: 'l1', seed: 'r' });
    await service.submitQuiz(deps(ALICE), { lessonSlug: 'l1', answers: answersFor(quiz, 10) });
  }

  it('shows nothing due today and names tomorrow, then shows the sign tomorrow', async () => {
    await failSignA();
    const today = await service.getReviewQueue(deps(ALICE));
    expect(today).toMatchObject({ ok: true, today: '2026-12-13', queue: [], nextDue: '2026-12-14' });
    const tomorrow = await service.getReviewQueue(deps(ALICE, new Date('2026-12-14T02:00:00Z')));
    expect(tomorrow.ok && tomorrow.queue.map((item) => item.signSlug)).toContain('a');
  });

  it('moves a due sign up a stage when right and back to 0 when wrong', async () => {
    await failSignA();
    const tomorrow = new Date('2026-12-14T02:00:00Z');
    const right = await service.submitReview(deps(ALICE, tomorrow), { promptKey: 'a', answerValue: 'a' });
    expect(right).toMatchObject({ ok: true, correct: true, item: { signSlug: 'a', stage: 1, dueOn: '2026-12-17', doneAt: null } });
    const early = await service.submitReview(deps(ALICE, tomorrow), { promptKey: 'a', answerValue: 'a' });
    expect(early).toMatchObject({ ok: true, item: { stage: 1, dueOn: '2026-12-17' } });
    const wrong = await service.submitReview(deps(ALICE, tomorrow), { promptKey: 'a', answerValue: 'b' });
    expect(wrong).toMatchObject({ ok: true, correct: false, item: { stage: 0, dueOn: '2026-12-15' } });
  });

  it('refuses a sign that is not in the queue', async () => {
    expect(await service.submitReview(deps(ALICE), { promptKey: 'a', answerValue: 'a' })).toEqual({ ok: false, error: 'not_in_queue' });
  });
});

describe('mergeGuestProgress', () => {
  const guest = (): GuestProgress => ({
    ...emptyProgress(),
    lessons: { l1: { status: 'passed', bestScore: 9, updatedAt: '2026-12-10T00:00:00.000Z' }, gone: { status: 'passed', updatedAt: '2026-12-10T00:00:00.000Z' } },
    signs: { b: { understoodAt: '2026-12-10T00:00:00.000Z' } },
    reviews: { c: { stage: 1, dueOn: '2026-12-20', doneAt: null } },
  });
  const MERGE_ID = '33333333-3333-4333-8333-333333333333';

  it('merges once per merge id and drops slugs that are not in content', async () => {
    const first = await service.mergeGuestProgress(deps(ALICE), { mergeId: MERGE_ID, progress: guest() });
    expect(first.ok && first.merged).toBe(true);
    if (!first.ok) return;
    expect(first.snapshot.progress.lessons.l1).toMatchObject({ status: 'passed', bestScore: 9 });
    expect(first.snapshot.progress.lessons.gone).toBeUndefined();
    expect(first.snapshot.progress.signs.b).toBeDefined();
    expect(first.snapshot.progress.reviews.c).toEqual({ stage: 1, dueOn: '2026-12-20', doneAt: null });
    const again = await service.mergeGuestProgress(deps(ALICE), { mergeId: MERGE_ID, progress: guest() });
    expect(again.ok && again.merged).toBe(false);
  });

  it('keeps the lower stage and the nearer date when both sides have a sign', async () => {
    const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: 'l1', seed: 'm' });
    await service.submitQuiz(deps(ALICE), { lessonSlug: 'l1', answers: answersFor(quiz, 10) });
    const progress = { ...emptyProgress(), reviews: { a: { stage: 2, dueOn: '2026-12-30', doneAt: null } } };
    const merged = await service.mergeGuestProgress(deps(ALICE), { mergeId: MERGE_ID, progress });
    expect(merged.ok && merged.snapshot.progress.reviews.a).toEqual({ stage: 0, dueOn: '2026-12-14', doneAt: null });
  });

  it('keeps a sign in the queue when one side still waits on it', async () => {
    const quiz = buildQuiz({ lessons: LESSONS, lessonSlug: 'l1', seed: 'm2' });
    await service.submitQuiz(deps(ALICE), { lessonSlug: 'l1', answers: answersFor(quiz, 10) });
    const progress = { ...emptyProgress(), reviews: { a: { stage: 2, dueOn: '2026-12-01', doneAt: '2026-12-05T00:00:00.000Z' } } };
    const merged = await service.mergeGuestProgress(deps(ALICE), { mergeId: MERGE_ID, progress });
    expect(merged.ok && merged.snapshot.progress.reviews.a).toEqual({ stage: 0, dueOn: '2026-12-14', doneAt: null });
  });

  it('refuses progress that does not fit the shape', async () => {
    expect(await service.mergeGuestProgress(deps(ALICE), { mergeId: MERGE_ID, progress: { version: 9 } })).toEqual({ ok: false, error: 'invalid_input' });
  });
});

describe('export and delete', () => {
  it('exports only this account and deletes it after the typed confirmation', async () => {
    await service.markSignUnderstood(deps(ALICE), { signSlug: 'a', understood: true });
    await service.markSignUnderstood(deps(BOB), { signSlug: 'b', understood: true });
    const exported = await service.exportMyData(deps(ALICE));
    expect(JSON.stringify(exported)).toContain('"a"');
    expect(JSON.stringify(exported)).not.toContain(BOB);

    expect(await service.deleteMyAccount(deps(ALICE), { confirmation: 'hapus' })).toEqual({ ok: false, error: 'wrong_confirmation' });
    expect(await service.deleteMyAccount(deps(ALICE), { confirmation: DELETE_CONFIRMATION })).toEqual({ ok: true });
    for (const table of ['profiles', 'lesson_progress', 'sign_marks', 'quiz_attempts', 'quiz_answers', 'review_items', 'guest_merges']) {
      const { rows } = await db.query<{ n: number }>(`select count(*)::int as n from public.${table} where user_id = $1`, [ALICE]);
      expect(rows[0]?.n, table).toBe(0);
    }
    const bob = await service.getMyProgress(deps(BOB));
    expect(bob.ok && bob.snapshot.progress.signs.b).toBeDefined();
  });
});
