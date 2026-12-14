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
  /** The published lesson before this one in the module, which must be passed to unlock it (brief §12). */
  previous: { slug: string; title: string } | null;
};

export type ModuleEntry = {
  code: string;
  title: string;
  /** No lesson of the module is published, so it is shown as coming soon and nothing in it opens. */
  comingSoon: boolean;
  lessons: LessonEntry[];
};

/**
 * Status before any progress is known: every published lesson is open, unpublished ones are coming soon.
 * withProgress adds what the visitor has done, including the lock (F2-03).
 */
export function lessonStatus(lesson: Lesson): LessonStatus {
  return lesson.published ? { kind: 'open' } : { kind: 'coming_soon' };
}

/** An openable lesson takes its stored status; lessons that cannot be opened keep theirs. */
export function withProgress(status: LessonStatus, progress: LessonProgress | undefined): LessonStatus {
  if (!progress || !canOpen(status)) return status;
  return { kind: progress.status };
}

export const lockReason = (previousTitle: string): string => `Lulus kuis ${previousTitle} untuk membuka pelajaran ini.`;

/**
 * The status shown for a lesson (brief §12 "Status pelajaran"). The first published lesson of a module is open;
 * a later one is locked until the lesson before it is passed. A lesson that was already started or passed keeps its
 * stored status, so a lock never takes away progress (U41). Demo mode (`?demo=1`, guests only) opens everything.
 */
export function lessonDisplayStatus(
  lesson: Pick<LessonEntry, 'slug' | 'status' | 'previous'>,
  progressOf: (lessonSlug: string) => LessonProgress | undefined,
  demo: boolean,
): LessonStatus {
  const own = withProgress(lesson.status, progressOf(lesson.slug));
  if (own.kind !== 'open' || demo || lesson.previous === null) return own;
  return progressOf(lesson.previous.slug)?.status === 'passed' ? own : { kind: 'locked', reason: lockReason(lesson.previous.title) };
}

export function canOpen(status: LessonStatus): boolean {
  return status.kind === 'open' || status.kind === 'in_progress' || status.kind === 'passed';
}

export function lessonHref(system: SignSystem, lessonSlug: string): string {
  return `/belajar/${system}/${lessonSlug}`;
}

/** The published lesson before this one in its module, which must be passed first (brief §12). Null for the first. */
export function previousLesson(lessons: readonly Lesson[], lessonSlug: string): LessonEntry['previous'] {
  const index = lessons.findIndex((lesson) => lesson.slug === lessonSlug);
  const previous = lessons.slice(0, Math.max(index, 0)).findLast((lesson) => lesson.published);
  return previous ? { slug: previous.slug, title: previous.title } : null;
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
        previous: previousLesson(contentModule.lessons, lesson.slug),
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
