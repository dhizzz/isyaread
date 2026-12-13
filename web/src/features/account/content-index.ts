import type { ContentModule, Sign } from '@isyaread/content';
import type { QuizLesson } from '@/features/quiz/generator';
import { quizData } from '@/features/quiz/quiz-data';

/**
 * What the server checks slugs against (brief §17: "mengecek slug terhadap daftar konten"): published lessons and
 * the signs shown in them, spelled letters included. Built from the bundled content, never from the client.
 */
export type ContentIndex = {
  /** The quiz lessons of the module that holds a published lesson. */
  quizLessons: (lessonSlug: string) => QuizLesson[] | null;
  isLesson: (lessonSlug: string) => boolean;
  isSign: (signSlug: string) => boolean;
};

export function contentIndex(modules: readonly ContentModule[], signs: readonly Sign[]): ContentIndex {
  const byLesson = new Map<string, QuizLesson[]>();
  const taught = new Set<string>();
  for (const contentModule of modules) {
    // quizData keeps published lessons only, and its signs include the letters of their spelled words.
    const data = quizData(contentModule, signs);
    for (const lesson of data.lessons) byLesson.set(lesson.slug, data.lessons);
    for (const slug of Object.keys(data.signs)) taught.add(slug);
  }
  return {
    quizLessons: (lessonSlug) => byLesson.get(lessonSlug) ?? null,
    isLesson: (lessonSlug) => byLesson.has(lessonSlug),
    isSign: (signSlug) => taught.has(signSlug),
  };
}
