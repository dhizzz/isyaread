import { ImageResponse } from 'next/og';
import { PreviewCard } from '@/features/share/preview-card';
import { PREVIEW_SIZE, SITE_IMAGE } from '@/lib/site';

export const alt = SITE_IMAGE.alt;
export const size = PREVIEW_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    <PreviewCard title="Belajar BISINDO dan SIBI" subtitle="Video tiap isyarat, kamus, dan latihan mengeja." />,
    size,
  );
}
