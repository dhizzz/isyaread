import type { Metadata } from 'next';
import Link from 'next/link';
import { PageContainer } from '@/components/page-container';

export const metadata: Metadata = { title: 'Halaman tidak ditemukan' };

// The root not-found also answers every unmatched URL (Next.js 16.5.1 docs), so it stays a Server Component.
export default function NotFound() {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Halaman tidak ditemukan</h1>
      <p className="text-lg">Alamat ini tidak ada di isyaread. Mungkin salah ketik, atau halamannya sudah dipindah.</p>
      <p>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-control underline underline-offset-4">
          Kembali ke beranda
        </Link>
      </p>
    </PageContainer>
  );
}
