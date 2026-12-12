import { SYSTEMS } from '@isyaread/content';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PageContainer } from '@/components/page-container';
import { COMPARISON, CONTEXT, type Cell } from '@/features/about/comparison';
import { DATASET_CHANGES, DATASET_LICENSE, DATASETS, OTHER_CREDITS, videoCredits } from '@/features/about/credits';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { signs } from '@/lib/content';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Tentang',
  description: 'Tentang isyaread: perbedaan BISINDO dan SIBI, serta kredit untuk setiap video dan dataset yang dipakai.',
  path: '/tentang',
});

const LINK = 'underline underline-offset-4';
const DATE = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' });

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className={LINK}>
      {children}
    </a>
  );
}

function CellText({ cell }: { cell: Cell }) {
  return cell.href ? <ExternalLink href={cell.href}>{cell.text}</ExternalLink> : cell.text;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-6 flex flex-col gap-3">
      <h2 id={id} className="text-2xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

// Counted from the content, so the sentence stays true once reviewers start checking signs.
function reviewSentence(): string {
  const unreviewed = signs.filter((sign) => sign.review.status === 'unreviewed').length;
  if (unreviewed === 0) return 'Setiap isyarat menampilkan status tinjauannya.';
  const share = unreviewed === signs.length ? 'Semua isyarat' : `${unreviewed} dari ${signs.length} isyarat`;
  return `${share} di sini belum ditinjau orang Tuli atau pengajar. Video peraga adalah acuan utamanya, dan setiap isyarat menampilkan status tinjauannya.`;
}

export default function AboutPage() {
  const videos = videoCredits(signs);
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Tentang isyaread</h1>
      <p className="text-lg">
        isyaread adalah web untuk belajar bahasa isyarat BISINDO dan SIBI dari potongan video, satu isyarat setiap kali.
        Proyek ini dibuat untuk belajar dan sebagai portofolio.
      </p>
      {/* Update when quizzes (phase 2), the dictionary (phase 3), and webcam practice (phase 4) ship. */}
      <p>Saat ini yang tersedia adalah pelajaran video. Kuis, kamus, dan latihan huruf lewat webcam menyusul.</p>

      <Section id="perlu-diketahui" title="Yang perlu diketahui">
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>{reviewSentence()}</li>
          <li>isyaread tidak menerjemahkan bahasa isyarat.</li>
          <li>BISINDO dan SIBI adalah dua sistem yang berbeda, jadi materi dan labelnya selalu dipisah.</li>
        </ul>
      </Section>

      <Section id="bisindo-dan-sibi" title="BISINDO dan SIBI">
        <p>Ringkasan perbedaan keduanya, dengan tautan ke sumber tiap pernyataan.</p>
        {/* Fixed layout with breakable words keeps the three columns inside a 360 px screen. */}
        <table className="w-full table-fixed border-collapse text-left text-sm [overflow-wrap:anywhere] sm:text-base">
          <caption className="sr-only">Perbedaan BISINDO dan SIBI</caption>
          <thead>
            <tr className="border-b border-muted/40">
              <th scope="col" className="w-1/4 py-2 pr-3 font-semibold">
                Aspek
              </th>
              {SYSTEMS.map((system) => (
                <th key={system} scope="col" className="py-2 pr-3 font-semibold">
                  {SYSTEM_INFO[system].name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARISON.map((row) => (
              <tr key={row.aspect} className="border-b border-muted/20 align-top">
                <th scope="row" className="py-2 pr-3 font-medium">
                  {row.aspect}
                </th>
                <td className="py-2 pr-3">
                  <CellText cell={row.bisindo} />
                </td>
                <td className="py-2 pr-3">
                  <CellText cell={row.sibi} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <CellText cell={CONTEXT.acceptance} /> <CellText cell={CONTEXT.bilingual} />
        </p>
      </Section>

      <Section id="kredit" title="Kredit">
        <h3 className="text-xl font-semibold">Video</h3>
        <p>Video diputar lewat pemutar YouTube dari kanal pembuatnya. Video tidak diunduh atau diunggah ulang.</p>
        <ul className="flex flex-col gap-2">
          {videos.map((video) => (
            <li key={`${video.url ?? ''}${video.title ?? ''}${video.channel ?? ''}`}>
              {video.url ? <ExternalLink href={video.url}>{video.title ?? video.url}</ExternalLink> : video.title}
              {video.channel !== null && <> oleh {video.channel}</>}
              <span className="text-muted">
                {' · '}
                {SYSTEMS.filter((system) => video.signCounts[system])
                  .map((system) => `${video.signCounts[system]} isyarat ${SYSTEM_INFO[system].name}`)
                  .join(', ')}
              </span>
            </li>
          ))}
        </ul>

        <h3 className="mt-2 text-xl font-semibold">Dataset</h3>
        <p>
          Dipakai untuk audit data dan, nanti, untuk melatih model latihan webcam. Semuanya berlisensi{' '}
          <ExternalLink href={DATASET_LICENSE.url}>{DATASET_LICENSE.name}</ExternalLink>. {DATASET_CHANGES}
        </p>
        <ul className="flex flex-col gap-3">
          {DATASETS.map((dataset) => (
            <li key={dataset.doi} className="flex flex-col gap-0.5">
              <ExternalLink href={dataset.url}>{dataset.title}</ExternalLink>
              <span className="text-sm text-muted">
                {dataset.creators}. {dataset.version}, terbit {DATE.format(new Date(dataset.published))}. DOI{' '}
                <ExternalLink href={dataset.doi}>{dataset.doi.replace('https://doi.org/', '')}</ExternalLink>
              </span>
            </li>
          ))}
        </ul>

        <h3 className="mt-2 text-xl font-semibold">Huruf dan model</h3>
        <ul className="flex flex-col gap-3">
          {OTHER_CREDITS.map((credit) => (
            <li key={credit.name} className="flex flex-col gap-0.5">
              <ExternalLink href={credit.url}>{credit.name}</ExternalLink>
              <span className="text-sm text-muted">
                {credit.creator}. Lisensi <ExternalLink href={credit.licenseUrl}>{credit.license}</ExternalLink>.{' '}
                {credit.use}.
              </span>
            </li>
          ))}
        </ul>
      </Section>
    </PageContainer>
  );
}
