import { describe, expect, it } from 'vitest';
import {
  addDays,
  afterQuiz,
  afterReview,
  afterWrong,
  dueCount,
  dueQueue,
  mergeReviewItem,
  nextDueDate,
  todayIn,
  type ReviewItem,
} from '@/features/review/schedule';

const at = (iso: string) => new Date(iso);

describe('review schedule (brief §12 "Jadwal ulang")', () => {
  it('Ulangan benar tiga kali: tomorrow, then 3 days, then 7 days, then out of the queue', () => {
    let today = '2026-12-13';
    let item = afterWrong('a', today);
    expect(item).toEqual({ signSlug: 'a', stage: 0, dueOn: '2026-12-14', doneAt: null });

    today = item.dueOn;
    item = afterReview(item, true, today, at(`${today}T03:00:00Z`));
    expect(item).toMatchObject({ stage: 1, dueOn: '2026-12-17', doneAt: null });

    today = item.dueOn;
    item = afterReview(item, true, today, at(`${today}T03:00:00Z`));
    expect(item).toMatchObject({ stage: 2, dueOn: '2026-12-24', doneAt: null });

    today = item.dueOn;
    item = afterReview(item, true, today, at(`${today}T03:00:00Z`));
    expect(item.doneAt).toBe('2026-12-24T03:00:00.000Z');
    expect(dueQueue([item], '2027-01-31')).toEqual([]);
  });

  it('Salah di tahap 2: back to stage 0, due tomorrow', () => {
    const item: ReviewItem = { signSlug: 'b', stage: 2, dueOn: '2026-12-20', doneAt: null };
    expect(afterReview(item, false, '2026-12-20', at('2026-12-20T05:00:00Z'))).toEqual({ signSlug: 'b', stage: 0, dueOn: '2026-12-21', doneAt: null });
    // Wrong before the due date resets too: "Salah kapan pun".
    expect(afterReview(item, false, '2026-12-15', at('2026-12-15T05:00:00Z'))).toMatchObject({ stage: 0, dueOn: '2026-12-16' });
  });

  it('a right answer before the due date does not move the stage', () => {
    const item: ReviewItem = { signSlug: 'c', stage: 1, dueOn: '2026-12-20', doneAt: null };
    expect(afterReview(item, true, '2026-12-19', at('2026-12-19T05:00:00Z'))).toBe(item);
  });

  it('a late review still moves up from the day it is done', () => {
    const item: ReviewItem = { signSlug: 'c', stage: 0, dueOn: '2026-12-10', doneAt: null };
    expect(afterReview(item, true, '2026-12-13', at('2026-12-13T05:00:00Z'))).toMatchObject({ stage: 1, dueOn: '2026-12-16' });
  });

  it('a quiz puts wrong signs at stage 0 and leaves the rest', () => {
    const kept: ReviewItem = { signSlug: 'k', stage: 2, dueOn: '2026-12-30', doneAt: null };
    const reset: ReviewItem = { signSlug: 'r', stage: 1, dueOn: '2026-12-30', doneAt: null };
    const items = afterQuiz([kept, reset], ['r', 'n', 'n'], '2026-12-13');
    expect(items).toHaveLength(3);
    expect(items).toContainEqual(kept);
    expect(items).toContainEqual({ signSlug: 'r', stage: 0, dueOn: '2026-12-14', doneAt: null });
    expect(items).toContainEqual({ signSlug: 'n', stage: 0, dueOn: '2026-12-14', doneAt: null });
  });

  it('dates follow the learner time zone, Asia/Jakarta by default', () => {
    // 18:30 UTC on the 13th is already the 14th in Jakarta (UTC+7).
    const now = at('2026-12-13T18:30:00Z');
    expect(todayIn('Asia/Jakarta', now)).toBe('2026-12-14');
    expect(todayIn('America/New_York', now)).toBe('2026-12-13');
    expect(todayIn('Not/AZone', now)).toBe('2026-12-14');
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('serves at most 20 due signs, longest waiting first, and names the next date when empty', () => {
    const items: ReviewItem[] = Array.from({ length: 25 }, (_, i) => ({
      signSlug: `s${String(i).padStart(2, '0')}`,
      stage: 0,
      dueOn: addDays('2026-11-01', 24 - i),
      doneAt: null,
    }));
    const queue = dueQueue(items, '2026-12-13');
    expect(queue).toHaveLength(20);
    expect(queue[0]!.signSlug).toBe('s24');
    expect(dueCount(items, '2026-12-13')).toBe(25);

    const later: ReviewItem[] = [
      { signSlug: 'x', stage: 1, dueOn: '2026-12-20', doneAt: null },
      { signSlug: 'y', stage: 0, dueOn: '2026-12-15', doneAt: null },
      { signSlug: 'z', stage: 2, dueOn: '2026-12-14', doneAt: '2026-12-01T00:00:00.000Z' },
    ];
    expect(dueQueue(later, '2026-12-13')).toEqual([]);
    expect(nextDueDate(later, '2026-12-13')).toBe('2026-12-15');
    expect(nextDueDate([], '2026-12-13')).toBeNull();
  });

  it('merges two entries with the lower stage and the nearer date', () => {
    const a: ReviewItem = { signSlug: 'm', stage: 2, dueOn: '2026-12-15', doneAt: null };
    const b: ReviewItem = { signSlug: 'm', stage: 1, dueOn: '2026-12-20', doneAt: null };
    expect(mergeReviewItem(a, b)).toEqual({ signSlug: 'm', stage: 1, dueOn: '2026-12-15', doneAt: null });
    const done: ReviewItem = { ...a, doneAt: '2026-12-01T00:00:00.000Z' };
    expect(mergeReviewItem(done, b)).toEqual(b);
    expect(mergeReviewItem(b, done)).toEqual(b);
  });
});
