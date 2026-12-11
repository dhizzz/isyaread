import { SYSTEMS, type SignSystem } from '@isyaread/content';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageContainer } from '@/components/page-container';
import { SystemBadge } from '@/components/system-badge';
import { publishedLessonCount } from '@/features/learn/catalog';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { getModules } from '@/lib/content';

export const metadata: Metadata = { title: 'Belajar' };

export default function LearnPage() {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Belajar</h1>
      <p className="text-lg">
        Pilih sistem isyarat. BISINDO dan SIBI adalah dua sistem yang berbeda, jadi materinya dipisah.
      </p>
      <ul className="flex flex-col gap-4">
        {SYSTEMS.map((system) => (
          <li key={system}>
            <SystemCard system={system} />
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}

function SystemCard({ system }: { system: SignSystem }) {
  const info = SYSTEM_INFO[system];
  const lessons = publishedLessonCount(getModules(system));
  return (
    <div className="relative flex flex-col items-start gap-2 rounded-card border border-muted/30 bg-surface p-5">
      <SystemBadge system={system} />
      <h2 className="text-xl font-semibold">
        <Link
          href={`/belajar/${system}`}
          className="underline-offset-4 after:absolute after:inset-0 after:rounded-card hover:underline"
        >
          {info.fullName}
        </Link>
      </h2>
      <p>{info.summary}</p>
      <p className="text-sm font-medium text-muted">
        {lessons > 0 ? `${lessons} pelajaran tersedia` : 'Materi segera hadir'}
      </p>
    </div>
  );
}
