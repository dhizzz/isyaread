'use client';

import Link from 'next/link';
import type { LessonEntry } from '@/features/learn/catalog';
import { useLessonLock } from '@/features/learn/use-lesson-lock';

type Props = {
  lessonSlug: string;
  previous: LessonEntry['previous'];
  /** Where the lesson to pass first lives. Null exactly when `previous` is. */
  previousHref: string | null;
};

/**
 * Shown on a lesson or quiz page that is still locked but was opened from its address. The lock steers the order of
 * the module, it does not hide content, so the page stays usable below the notice.
 */
export function LockedNotice({ lessonSlug, previous, previousHref }: Props) {
  const lock = useLessonLock(lessonSlug, previous);
  if (lock.kind !== 'locked' || previous === null || previousHref === null) return null;
  return (
    <div className="flex max-w-2xl flex-col gap-2 rounded-card border border-warning/60 bg-surface p-4">
      <p className="font-semibold">Pelajaran ini masih terkunci.</p>
      <p>{lock.reason} Isinya tetap bisa kamu lihat.</p>
      <p>
        <Link href={previousHref} className="inline-flex min-h-11 items-center rounded-control underline underline-offset-4">
          Buka {previous.title}
        </Link>
      </p>
    </div>
  );
}
