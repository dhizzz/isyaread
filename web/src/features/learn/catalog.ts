import type { ContentModule, Lesson, SignSystem } from '@isyaread/content';
import type { LessonProgress } from '@/features/progress/guest-progress';

export type LessonStatus =
  | { kind: 'open' }
  | { kind: 'in_progress' }
  | { kind: 'passed' }
  | { kind: 'locked'; reason: string }
  | { kind: 'coming_soon' };

export type LessonEntry = {
  slug: string;
  title: string;
  isReview: boolean;
  /** Sign slugs in teaching order. */
  signs: string[];
  status: LessonStatus;
  /** Null when the lesson cannot be opened yet. */
  href: string | null;
};

export type ModuleEntry = {
  code: string;
  title: string;
  /** No lesson of the module is published, so it is shown as coming soon and nothing in it opens. */
  comingSoon: boolean;
  lessons: LessonEntry[];
};

/**
 * Status before any progress is known. In phase 1 every published lesson is open (Q7 default); locking arrives with
 * quizzes in F2-03. withProgress adds what the visitor has done.
 */
export function lessonStatus(lesson: Lesson): LessonStatus {
  return lesson.published ? { kind: 'open' } : { kind: 'coming_soon' };
}

/** An openable lesson takes its stored status; lessons that cannot be opened keep theirs. */
export function withProgress(status: LessonStatus, progress: LessonProgress | undefined): LessonStatus {
  if (!progress || !canOpen(status)) return status;
  return { kind: progress.status };
}

export function canOpen(status: LessonStatus): boolean {
  return status.kind === 'open' || status.kind === 'in_progress' || status.kind === 'passed';
}

export function lessonHref(system: SignSystem, lessonSlug: string): string {
  return `/belajar/${system}/${lessonSlug}`;
}

/** Modules as getModules returns them (one system, sorted by order), shaped for the module list. */
export function moduleEntries(modules: readonly ContentModule[]): ModuleEntry[] {
  return modules.map((contentModule) => {
    const lessons = contentModule.lessons.map((lesson): LessonEntry => {
      const status = lessonStatus(lesson);
      return {
        slug: lesson.slug,
        title: lesson.title,
        isReview: lesson.kind === 'review',
        signs: lesson.signs,
        status,
        href: canOpen(status) ? lessonHref(contentModule.system, lesson.slug) : null,
      };
    });
    return {
      code: contentModule.code,
      title: contentModule.title,
      comingSoon: lessons.every((lesson) => lesson.status.kind === 'coming_soon'),
      lessons,
    };
  });
}

/** Published lessons across the given modules, for the system cards. */
export function publishedLessonCount(modules: readonly ContentModule[]): number {
  return modules.reduce((total, contentModule) => total + contentModule.lessons.filter((lesson) => lesson.published).length, 0);
}
