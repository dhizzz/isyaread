import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountSnapshot } from '@/features/account/store';
import { getMode, setMode } from '@/features/progress/account-store';
import { emptyProgress } from '@/features/progress/guest-progress';
import { getProgress } from '@/features/progress/progress-store';
import { ACCOUNT_SAVE_FAILED, markUnderstood, openLesson, saveQuiz } from '@/features/progress/progress-writes';
import type { QuizGrade } from '@/features/quiz/grading';

const actions = vi.hoisted(() => ({
  markLessonOpened: vi.fn(),
  markSignUnderstood: vi.fn(),
  submitQuiz: vi.fn(),
}));
vi.mock('@/features/account/actions', () => actions);

const snapshot = (progress = emptyProgress()): AccountSnapshot => ({ progress, timezone: 'Asia/Jakarta' });
const NOW = new Date('2026-12-13T13:00:00Z');
const GRADE: QuizGrade = { score: 8, total: 10, passed: true, answers: [] };

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
});

describe('guest writes', () => {
  it('stay in this browser and never call the server', async () => {
    await openLesson('l1', NOW);
    expect(await markUnderstood('a', true, NOW)).toBeNull();
    expect(await saveQuiz('l1', [], GRADE, NOW)).toEqual({ kind: 'saved' });
    expect(getProgress().lessons.l1?.status).toBe('passed');
    expect(getProgress().signs.a).toBeDefined();
    expect(actions.markLessonOpened).not.toHaveBeenCalled();
    expect(actions.markSignUnderstood).not.toHaveBeenCalled();
    expect(actions.submitQuiz).not.toHaveBeenCalled();
  });
});

describe('account writes', () => {
  beforeEach(() => setMode({ kind: 'account', snapshot: snapshot() }));

  it('go to the server and keep its snapshot, leaving this browser untouched', async () => {
    const opened = snapshot({ ...emptyProgress(), lessons: { l1: { status: 'in_progress', updatedAt: NOW.toISOString() } } });
    actions.markLessonOpened.mockResolvedValue({ ok: true, snapshot: opened });
    await openLesson('l1', NOW);
    expect(actions.markLessonOpened).toHaveBeenCalledWith({ lessonSlug: 'l1' });
    expect(getMode()).toEqual({ kind: 'account', snapshot: opened });
    expect(getProgress()).toEqual(emptyProgress());
  });

  it('show a mark at once and take it back when the server refuses', async () => {
    let finish: (value: unknown) => void = () => {};
    actions.markSignUnderstood.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const pending = markUnderstood('a', true, NOW);
    const shown = getMode();
    expect(shown.kind === 'account' && shown.snapshot?.progress.signs.a).toBeDefined();
    finish({ ok: false, error: 'server_error' });
    expect(await pending).toBe(ACCOUNT_SAVE_FAILED);
    const after = getMode();
    expect(after.kind === 'account' && after.snapshot?.progress.signs.a).toBeUndefined();
  });

  it('send the answers, not the score, and offer a retry when saving fails', async () => {
    actions.submitQuiz.mockResolvedValue({ ok: false, error: 'server_error' });
    const answers = [{ questionType: 'guess_meaning' as const, promptKey: 'a', answerValue: 'a', responseMs: 1 }];
    expect(await saveQuiz('l1', answers, GRADE, NOW)).toMatchObject({ kind: 'failed', canRetry: true });
    expect(actions.submitQuiz).toHaveBeenCalledWith({ lessonSlug: 'l1', answers });
    actions.submitQuiz.mockRejectedValue(new Error('offline'));
    expect(await saveQuiz('l1', answers, GRADE, NOW)).toMatchObject({ kind: 'failed', canRetry: true });
  });
});
