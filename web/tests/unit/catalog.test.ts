import type { ContentModule, Lesson } from '@isyaread/content';
import { describe, expect, it } from 'vitest';
import {
  canOpen,
  lessonHref,
  lessonStatus,
  lessonDisplayStatus,
  lockReason,
  moduleEntries,
  publishedLessonCount,
  withProgress,
} from '@/features/learn/catalog';

function lesson(slug: string, published: boolean, extra: Partial<Lesson> = {}): Lesson {
  return { slug, title: `Pelajaran ${slug}`, kind: 'lesson', objectives: ['Tujuan'], signs: ['s-a', 's-b'], words: [], published, ...extra };
}

function contentModule(code: string, lessons: Lesson[]): ContentModule {
  return { code, system: 'bisindo', title: `Modul ${code}`, order: 1, lessons };
}

describe('lessonStatus', () => {
  it('opens every published lesson in phase 1 and marks the rest coming soon (Q7)', () => {
    expect(lessonStatus(lesson('a', true))).toEqual({ kind: 'open' });
    expect(lessonStatus(lesson('b', false))).toEqual({ kind: 'coming_soon' });
  });
});

describe('withProgress', () => {
  const stored = (status: 'in_progress' | 'passed') => ({ status, updatedAt: '2026-12-11T10:00:00.000Z' });

  it('takes the stored status for a lesson that opens', () => {
    expect(withProgress({ kind: 'open' }, stored('in_progress'))).toEqual({ kind: 'in_progress' });
    expect(withProgress({ kind: 'open' }, stored('passed'))).toEqual({ kind: 'passed' });
  });

  it('keeps the base status without progress', () => {
    expect(withProgress({ kind: 'open' }, undefined)).toEqual({ kind: 'open' });
  });

  it('never opens a lesson that is coming soon or locked', () => {
    expect(withProgress({ kind: 'coming_soon' }, stored('in_progress'))).toEqual({ kind: 'coming_soon' });
    const locked = { kind: 'locked', reason: 'Lulus kuis sebelumnya dulu.' } as const;
    expect(withProgress(locked, stored('passed'))).toEqual(locked);
  });
});

describe('canOpen', () => {
  it('opens open, in-progress, and passed lessons only', () => {
    expect(canOpen({ kind: 'open' })).toBe(true);
    expect(canOpen({ kind: 'in_progress' })).toBe(true);
    expect(canOpen({ kind: 'passed' })).toBe(true);
    expect(canOpen({ kind: 'locked', reason: 'Lulus kuis sebelumnya dulu.' })).toBe(false);
    expect(canOpen({ kind: 'coming_soon' })).toBe(false);
  });
});

describe('moduleEntries', () => {
  it('links published lessons and leaves the others without a link', () => {
    const [entry] = moduleEntries([contentModule('fx1', [lesson('fx1-1', true), lesson('fx1-2', false)])]);

    expect(entry?.comingSoon).toBe(false);
    expect(entry?.lessons.map((item) => item.href)).toEqual([lessonHref('bisindo', 'fx1-1'), null]);
    expect(entry?.lessons[0]).toMatchObject({ title: 'Pelajaran fx1-1', signs: ['s-a', 's-b'], isReview: false });
  });

  it('marks a module with no published lesson as coming soon', () => {
    const [entry] = moduleEntries([contentModule('fx1', [lesson('fx1-1', false), lesson('fx1-2', false)])]);

    expect(entry?.comingSoon).toBe(true);
    expect(entry?.lessons.every((item) => item.href === null)).toBe(true);
  });

  it('keeps the given module order and flags review lessons', () => {
    const entries = moduleEntries([
      contentModule('fx2', [lesson('fx2-1', true)]),
      contentModule('fx1', [lesson('fx1-ulasan', true, { kind: 'review' })]),
    ]);

    expect(entries.map((entry) => entry.code)).toEqual(['fx2', 'fx1']);
    expect(entries[1]?.lessons[0]?.isReview).toBe(true);
  });
});

describe('publishedLessonCount', () => {
  it('counts published lessons across modules', () => {
    const modules = [
      contentModule('fx1', [lesson('fx1-1', true), lesson('fx1-2', false)]),
      contentModule('fx2', [lesson('fx2-1', true)]),
    ];
    expect(publishedLessonCount(modules)).toBe(2);
    expect(publishedLessonCount([])).toBe(0);
  });
});

describe('lessonHref', () => {
  it('nests the lesson under its system', () => {
    expect(lessonHref('sibi', 'sibi-s1-1')).toBe('/belajar/sibi/sibi-s1-1');
  });
});

describe('lessonDisplayStatus (brief §12 "Status pelajaran")', () => {
  const [entry] = moduleEntries([
    contentModule('fx1', [lesson('fx1-1', true), lesson('fx1-2', false), lesson('fx1-3', true), lesson('fx1-4', true)]),
  ]);
  const [first, unpublished, third, fourth] = entry!.lessons;
  const at = '2026-12-13T00:00:00.000Z';
  const progress = (stored: Record<string, 'in_progress' | 'passed'>) => (slug: string) =>
    stored[slug] ? { status: stored[slug], updatedAt: at } : undefined;

  it('links each lesson to the published lesson before it', () => {
    expect(first!.previous).toBeNull();
    expect(unpublished!.previous).toEqual({ slug: 'fx1-1', title: 'Pelajaran fx1-1' });
    expect(third!.previous).toEqual({ slug: 'fx1-1', title: 'Pelajaran fx1-1' });
    expect(fourth!.previous).toEqual({ slug: 'fx1-3', title: 'Pelajaran fx1-3' });
  });

  it('opens the first lesson and locks the next until the one before it is passed', () => {
    const none = progress({});
    expect(lessonDisplayStatus(first!, none, false)).toEqual({ kind: 'open' });
    expect(lessonDisplayStatus(third!, none, false)).toEqual({ kind: 'locked', reason: lockReason('Pelajaran fx1-1') });
    expect(lessonDisplayStatus(third!, progress({ 'fx1-1': 'in_progress' }), false).kind).toBe('locked');
    expect(lessonDisplayStatus(third!, progress({ 'fx1-1': 'passed' }), false)).toEqual({ kind: 'open' });
    expect(lessonDisplayStatus(fourth!, progress({ 'fx1-1': 'passed' }), false).kind).toBe('locked');
    expect(lessonDisplayStatus(unpublished!, progress({ 'fx1-1': 'passed' }), false)).toEqual({ kind: 'coming_soon' });
  });

  it('keeps a lesson already started or passed, so a lock never takes progress away', () => {
    expect(lessonDisplayStatus(fourth!, progress({ 'fx1-4': 'in_progress' }), false)).toEqual({ kind: 'in_progress' });
    expect(lessonDisplayStatus(fourth!, progress({ 'fx1-4': 'passed' }), false)).toEqual({ kind: 'passed' });
  });

  it('opens every published lesson in demo mode', () => {
    expect(lessonDisplayStatus(fourth!, progress({}), true)).toEqual({ kind: 'open' });
    expect(lessonDisplayStatus(unpublished!, progress({}), true)).toEqual({ kind: 'coming_soon' });
  });
});
