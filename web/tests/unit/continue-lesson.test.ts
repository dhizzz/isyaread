import type { ContentModule, Lesson } from '@isyaread/content';
import { describe, expect, it } from 'vitest';
import { continueCandidates, pickContinueLesson } from '@/features/learn/continue-lesson';
import { emptyProgress, markLessonOpened, setUnderstood, type GuestProgress } from '@/features/progress/guest-progress';

const NOW = new Date('2026-12-11T10:00:00.000Z');

function lesson(slug: string, published = true): Lesson {
  return {
    slug,
    title: `Pelajaran ${slug}`,
    kind: 'lesson',
    objectives: ['Tujuan'],
    signs: [`${slug}-a`, `${slug}-b`],
    words: [],
    published,
  };
}

function contentModule(system: 'bisindo' | 'sibi', code: string, lessons: Lesson[]): ContentModule {
  return { code, system, title: `Modul ${code}`, order: 1, lessons };
}

const MODULES = [
  contentModule('bisindo', 'b1', [lesson('b1-1'), lesson('b1-2'), lesson('b1-3', false)]),
  contentModule('sibi', 's1', [lesson('s1-1')]),
];

function opened(...slugs: string[]): GuestProgress {
  return slugs.reduce((progress, slug) => markLessonOpened(progress, slug, NOW), emptyProgress());
}

describe('continueCandidates', () => {
  it('lists published lessons in order with their module name and link', () => {
    const candidates = continueCandidates(MODULES);

    expect(candidates.map((candidate) => candidate.slug)).toEqual(['b1-1', 'b1-2', 's1-1']);
    expect(candidates[0]).toMatchObject({
      system: 'bisindo',
      title: 'Pelajaran b1-1',
      moduleName: 'B1 · Modul b1',
      signs: ['b1-1-a', 'b1-1-b'],
      href: '/belajar/bisindo/b1-1',
    });
  });
});

describe('pickContinueLesson', () => {
  const candidates = continueCandidates(MODULES);

  it('offers nothing to a new visitor', () => {
    expect(pickContinueLesson(candidates, emptyProgress(), null)).toBeNull();
  });

  it('offers the first lesson in progress', () => {
    expect(pickContinueLesson(candidates, opened('b1-2', 's1-1'), null)?.slug).toBe('b1-2');
  });

  it('prefers the chosen system', () => {
    expect(pickContinueLesson(candidates, opened('b1-2', 's1-1'), 'sibi')?.slug).toBe('s1-1');
  });

  it('falls back to another system when the chosen one has nothing in progress', () => {
    expect(pickContinueLesson(candidates, opened('b1-1'), 'sibi')?.slug).toBe('b1-1');
  });

  it('skips a lesson whose signs are all marked', () => {
    let progress = opened('b1-1', 'b1-2');
    progress = setUnderstood(progress, 'b1-1-a', true, NOW);
    progress = setUnderstood(progress, 'b1-1-b', true, NOW);

    expect(pickContinueLesson(candidates, progress, null)?.slug).toBe('b1-2');
  });

  it('skips passed lessons and lessons that are no longer published', () => {
    const progress: GuestProgress = {
      ...emptyProgress(),
      lessons: {
        'b1-1': { status: 'passed', updatedAt: NOW.toISOString() },
        'b1-3': { status: 'in_progress', updatedAt: NOW.toISOString() },
      },
      signs: {},
    };

    expect(pickContinueLesson(candidates, progress, null)).toBeNull();
  });
});
