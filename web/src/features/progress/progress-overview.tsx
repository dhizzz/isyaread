'use client';

import Link from 'next/link';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { progressSummary, WEAK_MIN_ATTEMPTS, type SummaryCatalog } from '@/features/progress/summary';
import { useProgress } from '@/features/progress/use-progress';
import { formatDay, todayIn } from '@/features/review/schedule';

const LINK = 'inline-flex min-h-11 items-center underline underline-offset-4';
const CARD = 'flex flex-col gap-2 rounded-card border border-muted/60 bg-surface p-5';

const timeFormat = (timezone: string) =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: timezone });

/** The /progress page body (brief §9, US-10, F2-06). Reads progress in the browser, for guests and accounts alike. */
export function ProgressOverview({ catalog }: { catalog: SummaryCatalog }) {
  const { mode, progress, timezone, unavailable } = useProgress();
  if (mode === 'pending') return <p className="text-muted">Memuat progress…</p>;
  if (unavailable) return <p role="status">Progress tidak bisa dimuat dari akun kamu. Coba muat ulang halaman ini.</p>;

  const summary = progressSummary(progress, catalog, todayIn(timezone, new Date()));
  const format = timeFormat(timezone);

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted">
        {mode === 'account' ? 'Progress ini tersimpan di akun kamu.' : 'Progress ini hanya tersimpan di browser ini.'}
      </p>

      <section aria-labelledby="pelajaran-lulus" className="flex flex-col gap-3">
        <h2 id="pelajaran-lulus" className="text-2xl font-semibold">
          Pelajaran lulus
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {summary.systems.map(({ system, passed, total }) => (
            <li key={system} className={CARD}>
              <span className="font-medium">{SYSTEM_INFO[system].name}</span>
              <span className="text-2xl font-bold">
                {passed} dari {total}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="ulangan" className="flex flex-col gap-2">
        <h2 id="ulangan" className="text-2xl font-semibold">
          Ulangan hari ini
        </h2>
        {summary.dueToday > 0 ? (
          <p className="flex flex-wrap items-center gap-x-3">
            <span>{summary.dueToday} isyarat perlu diulang.</span>
            <Link href="/ulang" className={LINK}>
              Mulai ulangan
            </Link>
          </p>
        ) : (
          <p>
            Tidak ada ulangan hari ini.
            {summary.nextDue && ` Ulangan berikutnya: ${formatDay(summary.nextDue)}.`}
          </p>
        )}
      </section>

      <section aria-labelledby="terlemah" className="flex flex-col gap-2">
        <h2 id="terlemah" className="text-2xl font-semibold">
          Isyarat terlemah
        </h2>
        {summary.weakest.length > 0 ? (
          <ol className="flex flex-col gap-1">
            {summary.weakest.map((sign) => (
              <li key={sign.slug}>
                <span className="font-medium">{sign.gloss}</span>: salah {sign.wrong} dari {sign.attempts} kali
              </li>
            ))}
          </ol>
        ) : (
          <p>Belum ada. Isyarat muncul di sini setelah ditanya minimal {WEAK_MIN_ATTEMPTS} kali di kuis dan pernah salah.</p>
        )}
      </section>

      <section aria-labelledby="riwayat-kuis" className="flex flex-col gap-2">
        <h2 id="riwayat-kuis" className="text-2xl font-semibold">
          Riwayat kuis
        </h2>
        {summary.quizzes.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {summary.quizzes.map((quiz) => (
              <li key={`${quiz.createdAt}-${quiz.lessonSlug}`} className="flex flex-wrap gap-x-3">
                {quiz.href ? (
                  <Link href={quiz.href} className="underline underline-offset-4">
                    {quiz.title}
                  </Link>
                ) : (
                  <span>{quiz.title}</span>
                )}
                <span>
                  Skor {quiz.score} dari {quiz.total}, {quiz.passed ? 'lulus' : 'belum lulus'}
                </span>
                <span className="text-muted">{format.format(new Date(quiz.createdAt))}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p>
            Belum ada kuis.{' '}
            <Link href="/belajar" className="underline underline-offset-4">
              Mulai belajar
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
