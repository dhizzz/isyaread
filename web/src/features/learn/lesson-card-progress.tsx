'use client';

import { withProgress, type LessonEntry } from '@/features/learn/catalog';
import { LessonCard } from '@/features/learn/lesson-card';
import { lessonProgress, understoodCount } from '@/features/progress/guest-progress';
import { useGuestProgress } from '@/features/progress/use-guest-progress';

/** LessonCard with the status and marks stored on this device (F1-07). Before hydration it shows the base status. */
export function LessonCardWithProgress({ lesson }: { lesson: LessonEntry }) {
  const progress = useGuestProgress();
  const status = withProgress(lesson.status, lessonProgress(progress, lesson.slug));
  const understood = lesson.href === null ? 0 : understoodCount(progress, lesson.signs);
  return <LessonCard lesson={{ ...lesson, status }} understood={understood} />;
}
