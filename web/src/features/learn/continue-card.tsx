'use client';

import Link from 'next/link';
import { pickContinueLesson, type ContinueCandidate } from '@/features/learn/continue-lesson';
import { useSystemPreference } from '@/features/learn/system-switcher';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { understoodCount } from '@/features/progress/guest-progress';
import { useGuestProgress } from '@/features/progress/use-guest-progress';

/** "Lanjutkan" for returning visitors (brief §9). Renders nothing for a new visitor or before hydration. */
export function ContinueCard({ candidates }: { candidates: ContinueCandidate[] }) {
  const progress = useGuestProgress();
  const preferred = useSystemPreference();
  const lesson = pickContinueLesson(candidates, progress, preferred);
  if (!lesson) return null;

  const details = [
    SYSTEM_INFO[lesson.system].name,
    lesson.moduleName,
    `${understoodCount(progress, lesson.signs)} dari ${lesson.signs.length} sudah paham`,
  ].join(' · ');
  return (
    <section
      aria-labelledby="lanjutkan"
      className="relative flex flex-col items-start gap-1 rounded-card border border-primary bg-surface p-5"
    >
      <h2 id="lanjutkan" className="text-sm font-medium text-muted">
        Lanjutkan
      </h2>
      <p className="text-xl font-semibold">
        {/* The link's ::after covers the card, as on the lesson cards. */}
        <Link href={lesson.href} className="underline-offset-4 after:absolute after:inset-0 after:rounded-card hover:underline">
          {lesson.title}
        </Link>
      </p>
      <p className="text-sm text-muted">{details}</p>
    </section>
  );
}
