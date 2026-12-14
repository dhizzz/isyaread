import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageContainer } from '@/components/page-container';
import { CameraLab } from '@/features/practice/ui/camera-lab';

export const metadata: Metadata = { title: 'Lab kamera', robots: { index: false } };

/** A development tool (brief §9). Production builds answer 404. */
export default function CameraLabPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Lab kamera</h1>
      <p className="text-lg">
        Alat uji untuk pengembangan. Tebakan huruf dan vektor fitur belum ada, karena modelnya belum dibuat.
      </p>
      <CameraLab />
    </PageContainer>
  );
}
