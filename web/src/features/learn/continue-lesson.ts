import type { ContentModule, SignSystem } from '@isyaread/content';
import { lessonHref } from '@/features/learn/catalog';
import { lessonProgress, understoodCount, type GuestProgress } from '@/features/progress/guest-progress';

export type ContinueCandidate = {
  system: SignSystem;
  slug: string;
  title: string;
  /** "B1 · Abjad" */
  moduleName: string;
  signs: string[];
  href: string;
};

/** Published lessons in the order given (systems, then module order, then lesson order). */
export function continueCandidates(modules: readonly ContentModule[]): ContinueCandidate[] {
  return modules.flatMap((contentModule) =>
    contentModule.lessons
      .filter((lesson) => lesson.published)
      .map((lesson) => ({
        system: contentModule.system,
        slug: lesson.slug,
        title: lesson.title,
        moduleName: `${contentModule.code.toUpperCase()} · ${contentModule.title}`,
        signs: lesson.signs,
        href: lessonHref(contentModule.system, lesson.slug),
      })),
  );
}

/**
 * The lesson for the home page's "Lanjutkan" card (brief §9): the first lesson in progress whose signs are not all
 * marked yet, from the chosen system when it has one. A lesson with every sign marked is done for phase 1 (Q7), so it
 * is not offered again.
 */
export function pickContinueLesson(
  candidates: readonly ContinueCandidate[],
  progress: GuestProgress,
  preferred: SignSystem | null,
): ContinueCandidate | null {
  const unfinished = candidates.filter(
    (lesson) =>
      lessonProgress(progress, lesson.slug)?.status === 'in_progress' &&
      understoodCount(progress, lesson.signs) < lesson.signs.length,
  );
  return unfinished.find((lesson) => lesson.system === preferred) ?? unfinished[0] ?? null;
}
