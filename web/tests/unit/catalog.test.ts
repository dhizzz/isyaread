import type { ContentModule, Lesson } from '@isyaread/content';
import { describe, expect, it } from 'vitest';
import {
  canOpen,
  lessonHref,
  lessonStatus,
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
