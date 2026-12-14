import type { Metadata } from 'next';
import { PageContainer } from '@/components/page-container';
import { reviewMaterial } from '@/features/review/review-data';
import { ReviewRunner } from '@/features/review/review-runner';
import { modules, signs } from '@/lib/content';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Ulang',
  description: 'Ulangan hari ini: isyarat yang perlu diulang ditanya lagi sesuai jadwal.',
  path: '/ulang',
});

// Brief §9 "Antrean ulang", F2-05. The queue lives in the browser or the account, so the page is a static shell and
// the client fills it in.
export default function ReviewPage() {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Ulangan hari ini</h1>
      <p className="text-muted">
        Isyarat yang salah dijawab di kuis muncul lagi besok, lalu 3 hari dan 7 hari kemudian kalau dijawab benar. Paling
        banyak 20 isyarat sekali ulang.
      </p>
      <ReviewRunner material={reviewMaterial(modules, signs)} />
    </PageContainer>
  );
}
