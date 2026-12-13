import type { SignSystem } from '@isyaread/content';
import { reviewItems, type GuestProgress } from '@/features/progress/guest-progress';
import { dueCount, nextDueDate } from '@/features/review/schedule';

/** Least attempts before a sign can count among the weakest (brief "Ringkasan progress"). */
export const WEAK_MIN_ATTEMPTS = 3;
export const WEAK_LIMIT = 5;

/** What the summary needs to know about content, built on the server from published lessons. */
export type SummaryCatalog = {
  systems: { system: SignSystem; lessons: { slug: string; title: string; href: string }[] }[];
  glosses: Record<string, string>;
};

export type ProgressSummary = {
  systems: { system: SignSystem; passed: number; total: number }[];
  dueToday: number;
  nextDue: string | null;
  /** Highest share of wrong answers first; ties go to more attempts, then the gloss. */
  weakest: { slug: string; gloss: string; attempts: number; wrong: number }[];
  /** Newest first. */
  quizzes: { lessonSlug: string; title: string; href: string | null; score: number; total: number; passed: boolean; createdAt: string }[];
};

/**
 * The progress page's numbers (brief §12 "Ringkasan progress", US-10, F2-06), from progress in the browser's shape,
 * so guests and accounts get the same summary. Lessons and signs no longer in content are left out of the counts.
 */
export function progressSummary(progress: GuestProgress, catalog: SummaryCatalog, today: string): ProgressSummary {
  const lessons = new Map(catalog.systems.flatMap(({ lessons }) => lessons.map((lesson) => [lesson.slug, lesson] as const)));
  const items = reviewItems(progress);

  const weakest = Object.entries(progress.signStats)
    .filter(([slug, stats]) => stats.attempts >= WEAK_MIN_ATTEMPTS && stats.wrong > 0 && catalog.glosses[slug] !== undefined)
    .map(([slug, stats]) => ({ slug, gloss: catalog.glosses[slug]!, attempts: stats.attempts, wrong: stats.wrong }))
    .sort((a, b) => b.wrong / b.attempts - a.wrong / a.attempts || b.attempts - a.attempts || a.gloss.localeCompare(b.gloss, 'id'))
    .slice(0, WEAK_LIMIT);

  return {
    systems: catalog.systems.map(({ system, lessons: systemLessons }) => ({
      system,
      passed: systemLessons.filter((lesson) => progress.lessons[lesson.slug]?.status === 'passed').length,
      total: systemLessons.length,
    })),
    dueToday: dueCount(items, today),
    nextDue: nextDueDate(items, today),
    weakest,
    quizzes: [...progress.quizzes].reverse().map((quiz) => {
      const lesson = lessons.get(quiz.lessonSlug);
      return { ...quiz, title: lesson?.title ?? quiz.lessonSlug, href: lesson?.href ?? null };
    }),
  };
}
