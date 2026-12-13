'use client';

import { lessonDisplayStatus, type LessonEntry } from '@/features/learn/catalog';
import { useDemoParam } from '@/features/learn/demo-mode';
import { LessonCard } from '@/features/learn/lesson-card';
import { lessonProgress, understoodCount } from '@/features/progress/guest-progress';
import { useGuestProgress } from '@/features/progress/use-guest-progress';

/**
 * LessonCard with the stored status, the lock, and marks (F1-07, F2-03). Before hydration it shows the base status,
 * since progress lives in the browser.
 */
export function LessonCardWithProgress({ lesson }: { lesson: LessonEntry }) {
  const progress = useGuestProgress();
  const demo = useDemoParam();
  const status = lessonDisplayStatus(lesson, (slug) => lessonProgress(progress, slug), demo);
  const href = status.kind === 'locked' ? null : lesson.href;
  const understood = href === null ? 0 : understoodCount(progress, lesson.signs);
  return <LessonCard lesson={{ ...lesson, status, href }} understood={understood} />;
}
