import Link from 'next/link';
import type { LessonEntry, LessonStatus } from '@/features/learn/catalog';

type StatusKind = LessonStatus['kind'];

const STATUS: Record<StatusKind, { label: string; className: string; icon: string }> = {
  open: { label: 'Terbuka', className: 'text-primary', icon: 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm0 1.5a5 5 0 1 0 0 10A5 5 0 0 0 8 3Z' },
  in_progress: {
    label: 'Sedang dipelajari',
    className: 'text-warning',
    icon: 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM8 3v10a5 5 0 0 0 0-10Z',
  },
  passed: {
    label: 'Lulus',
    className: 'text-success',
    icon: 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm3 4.2-1-1-3 3.1-1.4-1.4-1 1 2.4 2.4 4-4.1Z',
  },
  locked: {
    label: 'Terkunci',
    className: 'text-muted',
    icon: 'M5 7V5a3 3 0 0 1 6 0v2h1v7H4V7h1Zm1.5 0h3V5a1.5 1.5 0 0 0-3 0v2Z',
  },
  coming_soon: {
    label: 'Segera hadir',
    className: 'text-muted',
    icon: 'M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3Zm.75 1.5v3.2l2.1 1.3-.8 1.3-2.8-1.8V4.5h1.5Z',
  },
};

// US-02: the status reads through an icon and its text together, never through color alone.
function StatusLabel({ kind }: { kind: StatusKind }) {
  const { label, className, icon } = STATUS[kind];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 fill-current">
        <path fillRule="evenodd" d={icon} />
      </svg>
      {label}
    </span>
  );
}

function understoodText(understood: number, total: number): string | null {
  if (understood === 0) return null;
  return understood >= total ? 'semua sudah paham' : `${understood} sudah paham`;
}

type Props = {
  lesson: LessonEntry;
  /** Signs of this lesson marked "Sudah paham" on this device. */
  understood?: number;
};

export function LessonCard({ lesson, understood = 0 }: Props) {
  const { status } = lesson;
  const details = [
    `${lesson.signs.length} isyarat`,
    lesson.isReview ? 'ulasan seluruh modul' : null,
    understoodText(understood, lesson.signs.length),
  ]
    .filter((part) => part !== null)
    .join(' · ');
  return (
    <div className="relative flex flex-col gap-1 rounded-card border border-muted/30 bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 className="text-lg font-semibold">
          {lesson.href === null ? (
            lesson.title
          ) : (
            // The link's ::after covers the card, so the whole card is one click target with one accessible name.
            <Link href={lesson.href} className="underline-offset-4 after:absolute after:inset-0 after:rounded-card hover:underline">
              {lesson.title}
            </Link>
          )}
        </h3>
        <StatusLabel kind={status.kind} />
      </div>
      <p className="text-sm text-muted">{details}</p>
      {status.kind === 'locked' && <p className="text-sm">{status.reason}</p>}
    </div>
  );
}
