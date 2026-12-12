'use client';

import './globals.css';

// Replaces the root layout when the layout itself fails, so it brings its own html, body, and styles
// (Next.js 16.5.1 error.js reference). Metadata exports are not supported here, hence the <title> element.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col items-start justify-center gap-4 px-6 font-sans">
        <title>Galat · isyaread</title>
        <h1 className="text-3xl font-bold">isyaread gagal dimuat</h1>
        <p className="text-lg">Terjadi galat pada seluruh halaman. Coba muat lagi beberapa saat lagi.</p>
        <button
          type="button"
          onClick={retry}
          className="inline-flex min-h-11 items-center rounded-control bg-primary px-5 font-semibold text-on-primary"
        >
          Coba lagi
        </button>
      </body>
    </html>
  );
}
