import type { Sign } from '@isyaread/content';
import { ReviewStatusBadge } from '@/components/review-status-badge';
import { SystemBadge } from '@/components/system-badge';

/** The info card of brief §9: system, region, source, and review status (content rules 1, 2, and 6). */
export function SignInfo({ sign }: { sign: Sign }) {
  const { source } = sign;
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2 rounded-card border border-muted/30 bg-surface p-4">
      <dt className="text-sm text-muted">Sistem</dt>
      <dd>
        <SystemBadge system={sign.system} />
      </dd>
      {sign.system === 'bisindo' && (
        <>
          <dt className="text-sm text-muted">Daerah</dt>
          {/* Content rule 2 spells out the fallback text when the region of the demonstration is not known. */}
          <dd>{sign.region ?? 'daerah tidak diketahui'}</dd>
        </>
      )}
      <dt className="text-sm text-muted">Sumber</dt>
      <dd>
        {source.url === null ? (
          (source.title ?? 'Tidak diketahui')
        ) : (
          <a href={source.url} className="underline underline-offset-4">
            {source.title ?? source.url}
          </a>
        )}
        {source.channel !== null && <> oleh {source.channel}</>}
      </dd>
      <dt className="text-sm text-muted">Status tinjauan</dt>
      <dd>
        <ReviewStatusBadge review={sign.review} />
        {/* Key interface text from brief §10 for content not yet reviewed. */}
        {sign.review.status === 'unreviewed' && (
          <p className="mt-1 text-sm text-muted">Isyarat ini belum ditinjau orang Tuli atau pengajar.</p>
        )}
      </dd>
    </dl>
  );
}
