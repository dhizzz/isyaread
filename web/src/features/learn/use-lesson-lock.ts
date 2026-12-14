'use client';

import { lessonDisplayStatus, type LessonEntry } from '@/features/learn/catalog';
import { useDemoParam } from '@/features/learn/demo-mode';
import { lessonProgress } from '@/features/progress/guest-progress';
import { useProgress } from '@/features/progress/use-progress';

export type LessonLock = { kind: 'pending' } | { kind: 'unlocked' } | { kind: 'locked'; reason: string };

/**
 * Whether a lesson page that was reached directly is still locked, by the same rule as the lesson list. `pending`
 * until the session has been read. An account whose progress cannot be read counts as unlocked: the lock is then
 * unknown, and claiming one could be wrong.
 */
export function useLessonLock(lessonSlug: string, previous: LessonEntry['previous']): LessonLock {
  const { mode, progress, unavailable } = useProgress();
  const demo = useDemoParam();
  if (mode === 'pending') return { kind: 'pending' };
  if (unavailable) return { kind: 'unlocked' };
  const status = lessonDisplayStatus(
    { slug: lessonSlug, status: { kind: 'open' }, previous },
    (slug) => lessonProgress(progress, slug),
    demo && mode !== 'account',
  );
  return status.kind === 'locked' ? { kind: 'locked', reason: status.reason } : { kind: 'unlocked' };
}
