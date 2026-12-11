import type { Sign } from '@isyaread/content';

type Review = Sign['review'];

const LABEL: Record<Review['status'], string> = {
  unreviewed: 'Belum ditinjau',
  self_checked: 'Dicek sendiri',
  community_reviewed: 'Ditinjau komunitas',
  rejected: 'Ditolak',
};

// Every sign shows its review status (brief §4, content rule 1). Who reviewed and when is shown whenever the content
// records it; the schema requires both for any status other than unreviewed.
export function ReviewStatusBadge({ review }: { review: Review }) {
  const detail = review.reviewer !== null && review.date !== null ? ` oleh ${review.reviewer}, ${review.date}` : '';
  return (
    <span>
      <span className="font-semibold">{LABEL[review.status]}</span>
      {detail}
    </span>
  );
}
