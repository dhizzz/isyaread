import type { ContentModule, Sign } from '@isyaread/content';
import { letterSigns, spellWords } from '@/features/learn/lesson';
import { sequenceOf } from '@/features/learn/player/clip';
import type { QuizLesson } from '@/features/quiz/generator';

/** What the quiz screen needs of a sign: the gloss for options and answers, the video, and its source. */
export type QuizSign = Pick<Sign, 'slug' | 'gloss' | 'video' | 'source'>;

export type QuizData = {
  /** Published lessons of the module in teaching order, as the generator takes them. */
  lessons: QuizLesson[];
  signs: Record<string, QuizSign>;
  /** Letter sign slugs of each spelled word, for the fingerspell player. */
  spellings: Record<string, string[]>;
};

const pick = ({ slug, gloss, video, source }: Sign): QuizSign => ({ slug, gloss, video, source });

/**
 * Quiz material for one module. Unpublished lessons stay out, so no question asks about a sign the learner could not
 * have seen. A spelled word is only offered when every letter has a cut of one shared video: the fingerspell question
 * plays the letters in a row in one player (brief §12), which cannot jump between videos.
 */
export function quizData(contentModule: ContentModule, signs: readonly Sign[]): QuizData {
  const bySlug = new Map(signs.map((sign) => [sign.slug, sign]));
  const letters = letterSigns(signs, contentModule.system);
  const quizSigns: Record<string, QuizSign> = {};
  const spellings: Record<string, string[]> = {};
  const add = (slug: string) => {
    const sign = bySlug.get(slug);
    if (sign) quizSigns[slug] = pick(sign);
  };

  const lessons = contentModule.lessons
    .filter((lesson) => lesson.published)
    .map((lesson): QuizLesson => {
      lesson.signs.forEach(add);
      const words = spellWords(lesson.words, letters).flatMap(({ word, letters: spelled }) => {
        const slugs = spelled.map((letter) => letter.slug);
        if (slugs.some((slug) => slug === null)) return [];
        const known = slugs as string[];
        const videos = known.map((slug) => bySlug.get(slug)?.video);
        if (videos.some((video) => video === undefined) || sequenceOf(videos as Sign['video'][]) === null) return [];
        known.forEach(add);
        spellings[word] = known;
        return [word];
      });
      return { slug: lesson.slug, kind: lesson.kind, signs: lesson.signs, words };
    });

  return { lessons, signs: quizSigns, spellings };
}
