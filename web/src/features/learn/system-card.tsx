import type { SignSystem } from '@isyaread/content';
import Link from 'next/link';
import { SystemBadge } from '@/components/system-badge';
import { publishedLessonCount } from '@/features/learn/catalog';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { getModules } from '@/lib/content';

type Props = {
  system: SignSystem;
  /** Heading level, so the card fits the outline of the page it sits on. */
  level?: 2 | 3;
};

/** A system with its neutral summary and how many lessons are out, linking to its module list (US-01). */
export function SystemCard({ system, level = 2 }: Props) {
  const info = SYSTEM_INFO[system];
  const lessons = publishedLessonCount(getModules(system));
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <div className="relative flex h-full flex-col items-start gap-2 rounded-card border border-muted/30 bg-surface p-5">
      <SystemBadge system={system} />
      <Heading className="text-xl font-semibold">
        <Link
          href={`/belajar/${system}`}
          className="underline-offset-4 after:absolute after:inset-0 after:rounded-card hover:underline"
        >
          {info.fullName}
        </Link>
      </Heading>
      <p>{info.summary}</p>
      <p className="text-sm font-medium text-muted">
        {lessons > 0 ? `${lessons} pelajaran tersedia` : 'Materi segera hadir'}
      </p>
    </div>
  );
}
