'use client';

import { lessonDisplayStatus, type LessonEntry } from '@/features/learn/catalog';
import { useDemoParam } from '@/features/learn/demo-mode';
import { LessonCard } from '@/features/learn/lesson-card';
import { lessonProgress, understoodCount } from '@/features/progress/guest-progress';
import { useProgress } from '@/features/progress/use-progress';

/**
 * LessonCard with the stored status, the lock, and marks (F1-07, F2-03). Before hydration it shows the base status,
 * since progress is read in the browser. The demo address opens every lesson for guests only.
 */
export function LessonCardWithProgress({ lesson }: { lesson: LessonEntry }) {
  const { mode, progress } = useProgress();
  const demo = useDemoParam() && mode !== 'account';
  const status = lessonDisplayStatus(lesson, (slug) => lessonProgress(progress, slug), demo);
  const openHref = status.kind === 'locked' ? null : lesson.href;
  // The lesson page checks the lock too, so a reviewer's link keeps demo mode in the address.
  const href = openHref !== null && demo ? `${openHref}?demo=1` : openHref;
  const understood = href === null ? 0 : understoodCount(progress, lesson.signs);
  return <LessonCard lesson={{ ...lesson, status, href }} understood={understood} />;
}
