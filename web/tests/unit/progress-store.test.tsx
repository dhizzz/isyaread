import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LessonEntry } from '@/features/learn/catalog';
import { LessonCardWithProgress } from '@/features/learn/lesson-card-progress';
import { markLessonOpened, setUnderstood } from '@/features/progress/guest-progress';
import { getProgress, PROGRESS_KEY, updateProgress } from '@/features/progress/progress-store';

const NOW = new Date('2026-12-11T10:00:00.000Z');

describe('progress store', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('stores progress under isyarat:v1:progress', () => {
    expect(PROGRESS_KEY).toBe('isyarat:v1:progress');

    expect(updateProgress((progress) => markLessonOpened(progress, 'fx-1', NOW))).toBe(true);

    expect(JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? 'null')).toEqual({
      lessons: { 'fx-1': { status: 'in_progress', updatedAt: NOW.toISOString() } },
      signs: {},
      reviews: {},
      signStats: {},
      quizzes: [],
    });
  });

  it('returns the same object until the stored text changes, as useSyncExternalStore requires', () => {
    const first = getProgress();
    expect(getProgress()).toBe(first);

    updateProgress((progress) => setUnderstood(progress, 'fx-a', true, NOW));

    expect(getProgress()).not.toBe(first);
    expect(getProgress()).toBe(getProgress());
  });

  it('skips the write when nothing changes', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');

    expect(updateProgress((progress) => progress)).toBe(true);

    expect(setItem).not.toHaveBeenCalled();
  });

  it('reports a refused write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });

    expect(updateProgress((progress) => setUnderstood(progress, 'fx-a', true, NOW))).toBe(false);
  });
});

describe('LessonCardWithProgress', () => {
  afterEach(() => window.localStorage.clear());

  const lesson = (extra: Partial<LessonEntry> = {}): LessonEntry => ({
    slug: 'fx-1',
    title: 'Huruf A sampai E',
    isReview: false,
    signs: ['fx-a', 'fx-b'],
    status: { kind: 'open' },
    href: '/belajar/bisindo/fx-1',
    previous: null,
    ...extra,
  });

  it('shows the base status and no marks without progress', () => {
    render(<LessonCardWithProgress lesson={lesson()} />);

    expect(screen.getByText('Terbuka')).toBeDefined();
    expect(screen.getByText('2 isyarat')).toBeDefined();
  });

  it('shows an opened lesson as in progress with its marks', () => {
    updateProgress((progress) => setUnderstood(markLessonOpened(progress, 'fx-1', NOW), 'fx-a', true, NOW));

    render(<LessonCardWithProgress lesson={lesson()} />);

    expect(screen.getByText('Sedang dipelajari')).toBeDefined();
    expect(screen.getByText('2 isyarat · 1 sudah paham')).toBeDefined();
  });

  it('leaves a coming-soon lesson as it is, even with stored progress', () => {
    updateProgress((progress) => setUnderstood(markLessonOpened(progress, 'fx-1', NOW), 'fx-a', true, NOW));

    render(<LessonCardWithProgress lesson={lesson({ status: { kind: 'coming_soon' }, href: null })} />);

    expect(screen.getByText('Segera hadir')).toBeDefined();
    expect(screen.getByText('2 isyarat')).toBeDefined();
  });
});
