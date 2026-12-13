'use client';

import Link from 'next/link';
import { reviewItems } from '@/features/progress/guest-progress';
import { useProgress } from '@/features/progress/use-progress';
import { dueCount, todayIn } from '@/features/review/schedule';

/**
 * Today's review count for returning learners (brief §9 home page). Renders nothing when nothing is due or before the
 * page knows where progress lives.
 */
export function DueReviews() {
  const { mode, progress, timezone } = useProgress();
  if (mode === 'pending') return null;
  const count = dueCount(reviewItems(progress), todayIn(timezone, new Date()));
  if (count === 0) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 rounded-card border border-muted/60 bg-surface p-4">
      <span>{count} isyarat perlu diulang hari ini.</span>
      <Link href="/ulang" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">
        Mulai ulangan
      </Link>
    </p>
  );
}
