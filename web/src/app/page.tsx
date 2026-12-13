import { SYSTEMS } from '@isyaread/content';
import Link from 'next/link';
import { PageContainer } from '@/components/page-container';
import { ContinueCard } from '@/features/learn/continue-card';
import { continueCandidates } from '@/features/learn/continue-lesson';
import { SystemCard } from '@/features/learn/system-card';
import { DueReviews } from '@/features/review/due-reviews';
import { getModules } from '@/lib/content';

// Brief §9 home page. The "Coba latihan webcam" button waits for phase 4, since a button to a feature that does not
// exist yet would lead nowhere (CLAUDE.md rule 3).
export default function HomePage() {
  const candidates = continueCandidates(SYSTEMS.flatMap((system) => getModules(system)));
  return (
    <PageContainer>
      <div className="flex flex-col items-start gap-4">
        <h1 className="text-3xl font-bold">isyaread</h1>
        <p className="text-lg">Belajar bahasa isyarat BISINDO dan SIBI dari potongan video, satu isyarat setiap kali.</p>
        <Link
          href="/belajar"
          className="inline-flex min-h-11 items-center rounded-control bg-primary px-5 font-semibold text-on-primary"
        >
          Mulai belajar
        </Link>
      </div>
      <ContinueCard candidates={candidates} />
      <DueReviews />
      <section aria-labelledby="pilih-sistem" className="mt-4 flex flex-col gap-3">
        <h2 id="pilih-sistem" className="text-2xl font-semibold">
          Pilih sistem
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {SYSTEMS.map((system) => (
            <li key={system}>
              <SystemCard system={system} level={3} />
            </li>
          ))}
        </ul>
      </section>
      <p className="text-sm text-muted">
        Tanpa masuk, progress belajar hanya disimpan di browser ini. Video baru dimuat dari YouTube setelah tombol putar
        ditekan.{' '}
        <Link href="/privasi" className="inline-flex min-h-6 items-center text-text underline underline-offset-4">
          Baca penjelasan privasi
        </Link>
      </p>
    </PageContainer>
  );
}
