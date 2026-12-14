import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageContainer } from '@/components/page-container';
import { SystemBadge } from '@/components/system-badge';
import { lessonHref, previousLesson } from '@/features/learn/catalog';
import { LockedNotice } from '@/features/learn/locked-notice';
import { lessonPage } from '@/features/learn/lesson';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { quizData } from '@/features/quiz/quiz-data';
import { quizNote } from '@/features/quiz/quiz-notes';
import { QuizRunner } from '@/features/quiz/quiz-runner';
import { getLesson, modules, signs } from '@/lib/content';
import { pageMetadata } from '@/lib/site';

type Props = { params: Promise<{ system: string; lesson: string }> };

// Same addresses as the lesson pages: every published lesson has a quiz.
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
  return pageMetadata({
    title: `Kuis ${found.lesson.title} · ${name}`,
    description: `Kuis pelajaran ${found.lesson.title} (${name}): menebak arti, memilih isyarat, dan mengeja.`,
    path: `${lessonHref(found.system, found.lesson.slug)}/kuis`,
  });
}

export default function QuizPage({ params }: Props) {
  return (
    <PageContainer wide>
      {/* params is URL data, read inside Suspense so the prefetched shell is shared by every quiz link (U25). */}
      <Suspense fallback={<p className="text-muted">Memuat kuis…</p>}>
        <Quiz params={params} />
      </Suspense>
    </PageContainer>
  );
}

async function Quiz({ params }: Props) {
  const { system: systemParam, lesson: slug } = await params;
  const found = findLesson(systemParam, slug);
  if (!found) notFound();
  const { contentModule, lesson, system } = found;
  const href = lessonHref(system, lesson.slug);
  const published = contentModule.lessons.filter((candidate) => candidate.published);
  const next = published[published.findIndex((candidate) => candidate.slug === lesson.slug) + 1];
  const nextLesson = next ? { href: lessonHref(system, next.slug), title: next.title } : null;
  const previous = previousLesson(contentModule.lessons, lesson.slug);
  const note = quizNote(system, contentModule.code);

  return (
    <>
      <p>
        <Link href={href} className="inline-flex min-h-11 items-center rounded-control underline underline-offset-4">
          {lesson.title}
        </Link>
      </p>
      <div className="flex max-w-2xl flex-col items-start gap-2">
        <SystemBadge system={system} />
        <h1 className="text-3xl font-bold">Kuis {lesson.title}</h1>
        {note && <p className="rounded-control border border-warning/60 px-3 py-2 text-sm">{note}</p>}
      </div>
      <LockedNotice lessonSlug={lesson.slug} previous={previous} previousHref={previous && lessonHref(system, previous.slug)} />
      <QuizRunner
        {...quizData(contentModule, signs)}
        lessonSlug={lesson.slug}
        lessonHref={href}
        nextLesson={nextLesson}
      />
    </>
  );
}
