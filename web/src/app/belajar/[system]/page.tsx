import { isSignSystem, SYSTEMS, type SignSystem } from '@isyaread/content';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageContainer } from '@/components/page-container';
import { SystemBadge } from '@/components/system-badge';
import { moduleEntries, type ModuleEntry } from '@/features/learn/catalog';
import { LessonCardWithProgress } from '@/features/learn/lesson-card-progress';
import { RememberSystem } from '@/features/learn/system-switcher';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { getModules } from '@/lib/content';
import { pageMetadata } from '@/lib/site';

type Props = { params: Promise<{ system: string }> };

export function generateStaticParams() {
  return SYSTEMS.map((system) => ({ system }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { system } = await params;
  if (!isSignSystem(system)) return {};
  const { name } = SYSTEM_INFO[system];
  return pageMetadata({ title: `Belajar ${name}`, description: `Daftar modul dan pelajaran ${name}.`, path: `/belajar/${system}` });
}

// Both systems are prerendered. Any other segment is checked at request time, after the shell is sent, so Next.js
// 16.5.1 answers with the not-found page and a noindex tag but status 200 (U25).
export default function SystemPage({ params }: Props) {
  return (
    <PageContainer>
      <p>
        <Link href="/belajar" className="inline-flex min-h-11 items-center rounded-control underline underline-offset-4">
          Pilih sistem lain
        </Link>
      </p>
      {/*
       * params is URL data. Read outside Suspense it would tie the prefetched App Shell to one URL, and links to the
       * other system could no longer navigate instantly (Next.js 16.5.1 insight instant-shell-url-data).
       */}
      <Suspense fallback={<p className="text-muted">Memuat daftar modul…</p>}>
        <SystemModules params={params} />
      </Suspense>
    </PageContainer>
  );
}

async function SystemModules({ params }: Props) {
  const { system } = await params;
  if (!isSignSystem(system)) notFound();
  const info = SYSTEM_INFO[system];
  const modules = moduleEntries(getModules(system));

  return (
    <>
      <RememberSystem system={system} />
      <div className="flex flex-col items-start gap-2">
        <SystemBadge system={system} />
        <h1 className="text-3xl font-bold">Belajar {info.name}</h1>
        <p className="text-lg text-muted">{info.fullName}</p>
      </div>
      {modules.length === 0 ? <NoModules system={system} /> : modules.map((entry) => <ModuleSection key={entry.code} entry={entry} />)}
    </>
  );
}

function ModuleSection({ entry }: { entry: ModuleEntry }) {
  const headingId = `modul-${entry.code}`;
  return (
    <section aria-labelledby={headingId} className="mt-4 flex flex-col gap-3">
      <h2 id={headingId} className="text-2xl font-semibold">
        {entry.code.toUpperCase()} · {entry.title}
      </h2>
      {entry.comingSoon && <p className="text-muted">Segera hadir: pelajaran di modul ini belum terbit.</p>}
      <ol className="flex flex-col gap-3">
        {entry.lessons.map((lesson) => (
          <li key={lesson.slug}>
            <LessonCardWithProgress lesson={lesson} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function NoModules({ system }: { system: SignSystem }) {
  const other = SYSTEMS.find((candidate) => candidate !== system);
  return (
    <div className="flex flex-col gap-2 rounded-card border border-muted/30 bg-surface p-5">
      <p className="text-lg">Materi {SYSTEM_INFO[system].name} belum tersedia.</p>
      {other && (
        <p>
          Sementara itu, kamu bisa{' '}
          <Link href={`/belajar/${other}`} className="underline underline-offset-4">
            belajar {SYSTEM_INFO[other].name}
          </Link>
          .
        </p>
      )}
    </div>
  );
}
