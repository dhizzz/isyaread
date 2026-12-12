import { describe, expect, it } from 'vitest';
import {
  emptyProgress,
  isUnderstood,
  lessonProgress,
  markLessonOpened,
  parseProgress,
  setUnderstood,
  understoodCount,
} from '@/features/progress/guest-progress';

const NOW = new Date('2026-12-11T10:00:00.000Z');
const LATER = new Date('2026-12-12T08:30:00.000Z');

describe('parseProgress', () => {
  it('reads stored progress', () => {
    const stored = {
      lessons: { 'fx-1': { status: 'in_progress', updatedAt: NOW.toISOString() } },
      signs: { 'fx-huruf-a': { understoodAt: NOW.toISOString() } },
    };

    expect(parseProgress(JSON.stringify(stored))).toEqual(stored);
  });

  it.each([
    ['nothing stored', null],
    ['text that is not JSON', '{not json'],
    ['the wrong shape', JSON.stringify({ lessons: [], signs: {} })],
    ['an unknown status', JSON.stringify({ lessons: { 'fx-1': { status: 'done', updatedAt: NOW.toISOString() } }, signs: {} })],
    ['a date that is not ISO', JSON.stringify({ lessons: {}, signs: { 'fx-a': { understoodAt: 'kemarin' } } })],
    ['a key that is not a slug', '{"lessons":{},"signs":{"__proto__":{"understoodAt":"2026-12-11T10:00:00.000Z"}}}'],
  ])('treats %s as no progress', (_, raw) => {
    expect(parseProgress(raw)).toEqual(emptyProgress());
  });
});

describe('markLessonOpened', () => {
  it('puts an opened lesson in progress', () => {
    const progress = markLessonOpened(emptyProgress(), 'fx-1', NOW);

    expect(lessonProgress(progress, 'fx-1')).toEqual({ status: 'in_progress', updatedAt: NOW.toISOString() });
  });

  it('leaves a lesson already in progress untouched, keeping its first date', () => {
    const opened = markLessonOpened(emptyProgress(), 'fx-1', NOW);

    expect(markLessonOpened(opened, 'fx-1', LATER)).toBe(opened);
  });

  it('never drops a passed lesson back to in progress', () => {
    const passed = { lessons: { 'fx-1': { status: 'passed' as const, updatedAt: NOW.toISOString() } }, signs: {} };

    expect(lessonProgress(markLessonOpened(passed, 'fx-1', LATER), 'fx-1')?.status).toBe('passed');
  });

  it('does not read inherited properties as lessons', () => {
    expect(lessonProgress(emptyProgress(), 'toString')).toBeUndefined();
  });
});

describe('setUnderstood', () => {
  it('marks and unmarks a sign without changing the original', () => {
    const empty = emptyProgress();
    const marked = setUnderstood(empty, 'fx-huruf-a', true, NOW);

    expect(isUnderstood(marked, 'fx-huruf-a')).toBe(true);
    expect(marked.signs['fx-huruf-a']).toEqual({ understoodAt: NOW.toISOString() });
    expect(isUnderstood(empty, 'fx-huruf-a')).toBe(false);

    const unmarked = setUnderstood(marked, 'fx-huruf-a', false, LATER);
    expect(isUnderstood(unmarked, 'fx-huruf-a')).toBe(false);
    expect(isUnderstood(marked, 'fx-huruf-a')).toBe(true);
  });

  it('returns the same object when nothing changes, keeping the first mark date', () => {
    const marked = setUnderstood(emptyProgress(), 'fx-huruf-a', true, NOW);

    expect(setUnderstood(marked, 'fx-huruf-a', true, LATER)).toBe(marked);
    const empty = emptyProgress();
    expect(setUnderstood(empty, 'fx-huruf-a', false, NOW)).toBe(empty);
  });

  it('does not read inherited properties as marks', () => {
    expect(isUnderstood(emptyProgress(), 'constructor')).toBe(false);
  });
});

describe('understoodCount', () => {
  it('counts the marked signs among the given ones', () => {
    let progress = setUnderstood(emptyProgress(), 'fx-a', true, NOW);
    progress = setUnderstood(progress, 'fx-c', true, NOW);
    progress = setUnderstood(progress, 'other-lesson-sign', true, NOW);

    expect(understoodCount(progress, ['fx-a', 'fx-b', 'fx-c'])).toBe(2);
    expect(understoodCount(progress, [])).toBe(0);
  });
});
