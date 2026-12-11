'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { PageContainer } from '@/components/page-container';

// Props follow the Next.js 16.5.1 error.js reference: `error` is unknown and recovery is `retry`.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Stays in this browser's console; nothing is sent anywhere.
    console.error(error);
  }, [error]);

  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Halaman gagal dimuat</h1>
      <p className="text-lg">Terjadi galat saat menampilkan halaman ini. Coba muat lagi. Kalau tetap gagal, kembali ke beranda.</p>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={retry}
          className="inline-flex min-h-11 items-center rounded-control bg-primary px-5 font-semibold text-on-primary"
        >
          Coba lagi
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-control underline underline-offset-4">
          Kembali ke beranda
        </Link>
      </div>
    </PageContainer>
  );
}
