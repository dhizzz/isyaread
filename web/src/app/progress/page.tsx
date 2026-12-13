import { SYSTEMS } from '@isyaread/content';
import type { Metadata } from 'next';
import { PageContainer } from '@/components/page-container';
import { lessonHref } from '@/features/learn/catalog';
import { ProgressOverview } from '@/features/progress/progress-overview';
import type { SummaryCatalog } from '@/features/progress/summary';
import { getModules, signs } from '@/lib/content';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Progress',
  description: 'Ringkasan belajar: pelajaran yang lulus, isyarat yang sudah dipahami, dan isyarat yang paling sering salah.',
  path: '/progress',
});

// Brief §9 "Ringkasan belajar", F2-06. Webcam sessions join the history in phase 4.
function summaryCatalog(): SummaryCatalog {
  return {
    systems: SYSTEMS.map((system) => ({
      system,
      lessons: getModules(system).flatMap((contentModule) =>
        contentModule.lessons
          .filter((lesson) => lesson.published)
          .map((lesson) => ({ slug: lesson.slug, title: lesson.title, href: lessonHref(system, lesson.slug) })),
      ),
    })),
    glosses: Object.fromEntries(signs.map((sign) => [sign.slug, sign.gloss])),
  };
}

export default function ProgressPage() {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Progress</h1>
      <ProgressOverview catalog={summaryCatalog()} />
    </PageContainer>
  );
}
