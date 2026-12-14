import type { Metadata } from 'next';
import Link from 'next/link';
import { PageContainer } from '@/components/page-container';
import { CameraCheck } from '@/features/practice/ui/camera-check';
import { pageMetadata } from '@/lib/site';

// F4-02 builds the camera half of brief §9 "Persiapan latihan". Until the sessions exist (F4-10) the page says so, and
// neither the menu nor search engines lead here (CLAUDE.md rule 3).
export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Cek kamera',
    description: 'Cek kamera dan pembacaan tangan untuk latihan webcam.',
    path: '/latihan',
  }),
  robots: { index: false },
};

export default function PracticePage() {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Cek kamera</h1>
      <p className="text-lg">
        Latihan huruf lewat webcam belum tersedia. Halaman ini baru memeriksa apakah kamera menyala dan tanganmu terbaca.
      </p>
      <section aria-labelledby="privasi-kamera" className="flex flex-col gap-2">
        <h2 id="privasi-kamera" className="text-xl font-semibold">
          Sebelum menyalakan
        </h2>
        <p>
          Kamera dipakai untuk membaca bentuk tangan. Gambarnya diproses di perangkat ini dan tidak dikirim.{' '}
          <Link href="/privasi#kamera" className="underline underline-offset-4">
            Baca penjelasan privasi
          </Link>
        </p>
        <ul className="list-disc pl-6">
          <li>Ruangan terang</li>
          <li>Tangan terlihat penuh</li>
          <li>Jarak sekitar satu lengan dari kamera</li>
        </ul>
        <p className="text-muted">Pertama kali dinyalakan, browser mengunduh pembaca tangan sekitar 23 MB.</p>
      </section>
      <CameraCheck />
    </PageContainer>
  );
}
