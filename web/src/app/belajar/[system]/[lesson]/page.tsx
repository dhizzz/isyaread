import type { Sign } from '@isyaread/content';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageContainer } from '@/components/page-container';
import { SystemBadge } from '@/components/system-badge';
import { lessonHref, previousLesson } from '@/features/learn/catalog';
import { lessonPage, letterSigns, signsForLesson, spellWords } from '@/features/learn/lesson';
import { LessonStudio } from '@/features/learn/lesson-studio';
import { LockedNotice } from '@/features/learn/locked-notice';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { getLesson, getSign, modules, signs } from '@/lib/content';
import { pageMetadata } from '@/lib/site';

type Props = { params: Promise<{ system: string; lesson: string }> };

// [system] has no layout to pass its params down, so both segments are generated here (bottom up).
export function generateStaticParams() {
  return modules.flatMap((contentModule) =>
    contentModule.lessons
      .filter((lesson) => lesson.published)
      .map((lesson) => ({ system: contentModule.system, lesson: lesson.slug })),
  );
}

function findLesson(system: string, slug: string) {
  return lessonPage(getLesson(slug), system);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { system, lesson } = await params;
  const found = findLesson(system, lesson);
  if (!found) return {};
  const name = SYSTEM_INFO[found.system].name;
  const moduleName = `${found.contentModule.code.toUpperCase()} · ${found.contentModule.title}`;
  return pageMetadata({
    title: `${found.lesson.title} · ${name}`,
    description: `Pelajaran ${name} di modul ${moduleName}: video tiap isyarat, dengan sumber dan status tinjauan.`,
    path: lessonHref(found.system, found.lesson.slug),
  });
}

export default function LessonPage({ params }: Props) {
  return (
    <PageContainer wide>
      {/* params is URL data, read inside Suspense so the prefetched shell is shared by every lesson link (U25). */}
      <Suspense fallback={<p className="text-muted">Memuat pelajaran…</p>}>
        <Lesson params={params} />
      </Suspense>
    </PageContainer>
  );
}

async function Lesson({ params }: Props) {
  const { system: systemParam, lesson: slug } = await params;
  const found = findLesson(systemParam, slug);
  if (!found) notFound();
  const { contentModule, lesson, system } = found;

  // The validator guarantees every slug a published lesson names exists.
  const lessonSigns = lesson.signs.map((signSlug) => getSign(signSlug)).filter((sign): sign is Sign => sign !== undefined);
  const words = spellWords(lesson.words, letterSigns(signs, system));
  const moduleName = `${contentModule.code.toUpperCase()} · ${contentModule.title}`;
  const published = contentModule.lessons.filter((candidate) => candidate.published);
  const next = published[published.findIndex((candidate) => candidate.slug === lesson.slug) + 1];
  const previous = previousLesson(contentModule.lessons, lesson.slug);
  const nextStep = next
    ? { href: lessonHref(system, next.slug), label: `Lanjut ke ${next.title}` }
    : { href: `/belajar/${system}`, label: `Kembali ke daftar pelajaran ${moduleName}` };

  return (
    <>
      <p>
        <Link
          href={`/belajar/${system}`}
          className="inline-flex min-h-11 items-center rounded-control underline underline-offset-4"
        >
          {moduleName}
        </Link>
      </p>
      <div className="flex max-w-2xl flex-col items-start gap-2">
        <SystemBadge system={system} />
        <h1 className="text-3xl font-bold">{lesson.title}</h1>
      </div>
      <LockedNotice lessonSlug={lesson.slug} previous={previous} previousHref={previous && lessonHref(system, previous.slug)} />
      <section aria-labelledby="tujuan" className="flex max-w-2xl flex-col gap-2">
        <h2 id="tujuan" className="text-xl font-semibold">
          Tujuan
        </h2>
        <ul className="list-disc pl-6">
          {lesson.objectives.map((objective) => (
            <li key={objective}>{objective}</li>
          ))}
        </ul>
      </section>
      <LessonStudio
        lessonSlug={lesson.slug}
        previous={previous}
        lessonSigns={lessonSigns}
        signs={signsForLesson(lessonSigns, words, getSign)}
        words={words}
        nextStep={nextStep}
        spellName={lesson.kind === 'review'}
      />
      <section aria-labelledby="kuis" className="flex max-w-2xl flex-col gap-2">
        <h2 id="kuis" className="text-xl font-semibold">
          Kuis
        </h2>
        <p>10 soal dari pelajaran ini dan pelajaran sebelumnya di modul yang sama: tebak arti, pilih isyarat, dan baca ejaan.</p>
        <p>
          <Link
            href={`${lessonHref(system, lesson.slug)}/kuis`}
            className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-5 font-semibold text-on-primary"
          >
            Mulai kuis
          </Link>
        </p>
      </section>
    </>
  );
}
