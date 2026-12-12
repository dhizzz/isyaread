import type { ContentModule } from '@isyaread/content';
import { describe, expect, it } from 'vitest';
import { buildQuiz } from '@/features/quiz/generator';
import { quizData } from '@/features/quiz/quiz-data';
import { getModules, signs } from '@/lib/content';
import { letterSign } from './sign-fixture';

const A = letterSign('A', { video: { youtubeId: 'vid00000001', startSec: 1, endSec: 2 } });
const B = letterSign('B', { video: { youtubeId: 'vid00000001', startSec: 3, endSec: 4 } });
// Same letter set, but C comes from another video, so words with C cannot play in one player.
const C = letterSign('C', { video: { youtubeId: 'vid00000002', startSec: 1, endSec: 2 } });

const lesson = (slug: string, signSlugs: string[], words: string[], published = true) => ({
  slug,
  title: slug,
  kind: 'lesson' as const,
  objectives: ['uji'],
  signs: signSlugs,
  words,
  published,
});

const MODULE = {
  code: 'b1',
  system: 'bisindo',
  title: 'Abjad',
  order: 1,
  lessons: [lesson('b1-1', [A.slug, B.slug], ['ABBA']), lesson('b1-2', [C.slug], ['CAB', 'BABA']), lesson('b1-3', [C.slug], [], false)],
} as unknown as ContentModule;

describe('quizData', () => {
  it('keeps published lessons only, in order', () => {
    expect(quizData(MODULE, [A, B, C]).lessons.map((entry) => entry.slug)).toEqual(['b1-1', 'b1-2']);
  });

  it('offers only words whose letters share one video, with their letter slugs', () => {
    const data = quizData(MODULE, [A, B, C]);
    expect(data.lessons[1]?.words).toEqual(['BABA']);
    expect(data.spellings).toEqual({ ABBA: [A.slug, B.slug, B.slug, A.slug], BABA: [B.slug, A.slug, B.slug, A.slug] });
    expect(Object.keys(data.signs).sort()).toEqual([A.slug, B.slug, C.slug].sort());
  });

  it('builds a full quiz for every published lesson of the real content, with every sign it asks about', () => {
    for (const contentModule of [...getModules('bisindo'), ...getModules('sibi')]) {
      const data = quizData(contentModule, signs);
      for (const entry of data.lessons) {
        const questions = buildQuiz({ lessons: data.lessons, lessonSlug: entry.slug, seed: 'uji' });
        expect(questions).toHaveLength(10);
        for (const question of questions) {
          if (question.kind === 'fingerspell') expect(data.spellings[question.word]).toBeDefined();
          else for (const slug of [question.sign, ...question.options]) expect(data.signs[slug]).toBeDefined();
        }
      }
    }
  });
});
