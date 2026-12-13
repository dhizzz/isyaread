import { describe, expect, it } from 'vitest';
import { contentIndex } from '@/features/account/content-index';
import { modules, signs } from '@/lib/content';

describe('contentIndex', () => {
  const index = contentIndex(modules, signs);
  const published = modules.flatMap((contentModule) => contentModule.lessons.filter((lesson) => lesson.published));

  it('knows every published lesson and the signs shown in it', () => {
    expect(published.length).toBeGreaterThan(0);
    for (const lesson of published) {
      expect(index.isLesson(lesson.slug), lesson.slug).toBe(true);
      expect(index.quizLessons(lesson.slug)?.some((item) => item.slug === lesson.slug)).toBe(true);
      for (const sign of lesson.signs) expect(index.isSign(sign), sign).toBe(true);
    }
  });

  it('refuses slugs that are not published content', () => {
    expect(index.isLesson('bukan-pelajaran')).toBe(false);
    expect(index.quizLessons('bukan-pelajaran')).toBeNull();
    expect(index.isSign('bukan-isyarat')).toBe(false);
  });
});
