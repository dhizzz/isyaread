import type { ContentModule, Sign } from '@isyaread/content';
import { OPTIONS_PER_QUESTION } from '@/features/quiz/generator';
import { quizData, type QuizSign } from '@/features/quiz/quiz-data';

/** What the /ulang page needs to ask about any sign a quiz can put in the queue. */
export type ReviewMaterial = {
  signs: Record<string, QuizSign>;
  /** The sign slugs of the module each sign is taught in, for distractors. */
  pools: Record<string, string[]>;
};

/**
 * Built from published lessons only, like the quiz: a sign enters the queue through a quiz question, so it is always
 * a sign of a published lesson. A sign taught in more than one module takes its first module's signs as the pool.
 */
export function reviewMaterial(modules: readonly ContentModule[], signs: readonly Sign[]): ReviewMaterial {
  const material: ReviewMaterial = { signs: {}, pools: {} };
  for (const contentModule of modules) {
    const data = quizData(contentModule, signs);
    const pool = [...new Set(data.lessons.flatMap((lesson) => lesson.signs))].filter((slug) => data.signs[slug] !== undefined);
    if (pool.length < OPTIONS_PER_QUESTION) continue;
    for (const slug of pool) {
      material.signs[slug] ??= data.signs[slug]!;
      material.pools[slug] ??= pool;
    }
  }
  return material;
}
