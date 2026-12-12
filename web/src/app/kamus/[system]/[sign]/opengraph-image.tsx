import { ImageResponse } from 'next/og';
import { categoryLabel, TYPE_LABEL } from '@/features/dictionary/search';
import { PreviewCard } from '@/features/share/preview-card';
import { getSign, signs } from '@/lib/content';
import { PREVIEW_SIZE } from '@/lib/site';

// The sign page passes a per-sign alt text in its metadata; this one only covers the bare image route.
export const alt = 'Isyarat di kamus isyaread';
export const size = PREVIEW_SIZE;
export const contentType = 'image/png';

// Same addresses as the page, so every sign's picture is drawn at build time.
export function generateStaticParams() {
  return signs.map((sign) => ({ system: sign.system, sign: sign.slug }));
}

export default async function Image({ params }: { params: Promise<{ system: string; sign: string }> }) {
  const { system, sign: slug } = await params;
  const sign = getSign(slug);
  if (!sign || sign.system !== system) {
    return new ImageResponse(<PreviewCard title="Kamus" subtitle="Isyarat ini tidak ditemukan." />, size);
  }
  return new ImageResponse(
    <PreviewCard
      title={sign.gloss}
      subtitle={`Kamus · ${TYPE_LABEL[sign.type]} · ${categoryLabel(sign.category)}`}
      system={sign.system}
    />,
    size,
  );
}
