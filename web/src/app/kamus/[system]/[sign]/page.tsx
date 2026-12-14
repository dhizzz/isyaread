import type { Sign } from '@isyaread/content';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PageContainer } from '@/components/page-container';
import { SystemBadge } from '@/components/system-badge';
import { moduleSiblings } from '@/features/dictionary/detail';
import { categoryLabel, counterpart, entryHref, TYPE_LABEL } from '@/features/dictionary/search';
import { SignComparison } from '@/features/dictionary/sign-comparison';
import { SignInfo } from '@/features/learn/sign-info';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { ReportForm } from '@/features/report/report-form';
import { getModules, getSign, signs } from '@/lib/content';
import { pageMetadata } from '@/lib/site';

type Props = { params: Promise<{ system: string; sign: string }> };

// [system] has no layout to pass its params down, so both segments are generated here (bottom up).
export function generateStaticParams() {
  return signs.map((sign) => ({ system: sign.system, sign: sign.slug }));
}

/** The sign at this address, or undefined when the slug is unknown or belongs to the other system. */
function findSign(system: string, slug: string): Sign | undefined {
  const sign = getSign(slug);
  return sign?.system === system ? sign : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { system, sign: slug } = await params;
  const sign = findSign(system, slug);
  if (!sign) return {};
  const name = SYSTEM_INFO[sign.system].name;
  return pageMetadata({
    title: `${sign.gloss} · ${name}`,
    description: `Isyarat ${name} untuk "${sign.gloss}", dengan video, sumber, dan status tinjauan.`,
    path: entryHref(sign),
    image: { url: `${entryHref(sign)}/opengraph-image`, alt: `Kartu ${name} bertuliskan "${sign.gloss}"` },
  });
}

export default function SignPage({ params }: Props) {
  return (
    <PageContainer wide>
      <p>
        <Link href="/kamus" className="inline-flex min-h-11 items-center rounded-control underline underline-offset-4">
          Kembali ke kamus
        </Link>
      </p>
      {/* params is URL data, read inside Suspense so the prefetched shell is shared by every sign link (U25). */}
      <Suspense fallback={<p className="text-muted">Memuat isyarat…</p>}>
        <SignDetail params={params} />
      </Suspense>
    </PageContainer>
  );
}

async function SignDetail({ params }: Props) {
  const { system, sign: slug } = await params;
  const sign = findSign(system, slug);
  if (!sign) notFound();

  const details = [TYPE_LABEL[sign.type], categoryLabel(sign.category)].join(' · ');
  const pair = counterpart(sign, signs) ?? null;
  const siblings = moduleSiblings(sign.slug, getModules(sign.system));

  return (
    <>
      <div className="flex max-w-2xl flex-col items-start gap-2">
        <SystemBadge system={sign.system} />
        <h1 className="text-3xl font-bold break-words">{sign.gloss}</h1>
        <p className="text-muted">{details}</p>
        {sign.aliases.length > 0 && <p>Juga: {sign.aliases.join(', ')}</p>}
        {sign.description !== null && <p>{sign.description}</p>}
      </div>
      <SignComparison sign={sign} pair={pair} />
      <div className="max-w-2xl">
        <SignInfo sign={sign} />
      </div>
      <ReportForm signSlug={sign.slug} gloss={sign.gloss} />
      {siblings.map((group) => (
        <section key={group.code} aria-labelledby={`modul-${group.code}`} className="flex max-w-2xl flex-col gap-2">
          <h2 id={`modul-${group.code}`} className="text-xl font-semibold">
            Isyarat lain di {group.code.toUpperCase()} · {group.title}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {group.signs.flatMap((otherSlug) => {
              const other = getSign(otherSlug);
              return other
                ? [
                    <li key={otherSlug}>
                      <Link
                        href={entryHref(other)}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control border border-muted/30 px-3 font-semibold hover:bg-surface"
                      >
                        {other.gloss}
                      </Link>
                    </li>,
                  ]
                : [];
            })}
          </ul>
          <p>
            <Link
              href={`/belajar/${sign.system}`}
              className="inline-flex min-h-11 items-center rounded-control underline underline-offset-4"
            >
              Buka daftar pelajaran {SYSTEM_INFO[sign.system].name}
            </Link>
          </p>
        </section>
      ))}
    </>
  );
}
