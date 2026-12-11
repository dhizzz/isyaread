import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PageContainer } from '@/components/page-container';
import { CHARACTER_SHORTCUTS_KEY } from '@/features/learn/shortcut-preference';
import { SYSTEM_PREFERENCE_KEY } from '@/features/learn/system-preference';
import { ClearLocalData } from '@/features/privacy/clear-local-data';
import { PROGRESS_KEY } from '@/features/progress/progress-store';

export const metadata: Metadata = { title: 'Privasi' };

const LINK = 'underline underline-offset-4';
const UNTIL_CLEARED = 'Sampai dihapus lewat tombol di bawah atau data situs di browser dibersihkan';

type Row = { data: ReactNode; where: ReactNode; purpose: string; until: ReactNode };

function Key({ name }: { name: string }) {
  return <code className="text-sm [overflow-wrap:anywhere]">{name}</code>;
}

// Brief §18 inventory, limited to what exists today. Update this page when login (F1-08) or the webcam (phase 4)
// arrives.
const ROWS: Row[] = [
  {
    data: 'Progress belajar: pelajaran yang pernah dibuka dan isyarat yang ditandai Sudah paham, beserta waktunya',
    where: (
      <>
        Browser ini, kunci <Key name={PROGRESS_KEY} />
      </>
    ),
    purpose: 'Status pelajaran, hitungan sudah paham, dan kartu Lanjutkan',
    until: UNTIL_CLEARED,
  },
  {
    data: 'Sistem yang terakhir dibuka, BISINDO atau SIBI',
    where: (
      <>
        Browser ini, kunci <Key name={SYSTEM_PREFERENCE_KEY} />
      </>
    ),
    purpose: 'Menandai sistem pilihan di header',
    until: UNTIL_CLEARED,
  },
  {
    data: 'Pilihan mematikan pintasan R, 1, 2, dan 3, hanya kalau dimatikan',
    where: (
      <>
        Browser ini, kunci <Key name={CHARACTER_SHORTCUTS_KEY} />
      </>
    ),
    purpose: 'Mengingat pilihan itu di semua pelajaran',
    until: UNTIL_CLEARED,
  },
  {
    data: 'Catatan permintaan ke server',
    where: 'Vercel, penyedia hosting situs ini',
    purpose: 'Operasional situs',
    until: (
      <>
        Mengikuti{' '}
        <a href="https://vercel.com/legal/privacy-policy" className={LINK}>
          kebijakan privasi Vercel
        </a>
      </>
    ),
  },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-6 flex flex-col gap-3">
      <h2 id={id} className="text-2xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Privasi</h1>
      <p className="text-lg">
        Ringkasnya: isyaread belum punya akun, tidak memasang cookie, tidak memakai alat analitik, dan menyimpan progress
        belajar hanya di browser ini.
      </p>

      <Section id="data-disimpan" title="Data yang disimpan">
        <p>Data di browser ini tidak dikirim ke server isyaread.</p>
        <ul className="flex flex-col gap-3">
          {ROWS.map((row, index) => (
            // A list of small cards rather than a four-column table, which would not fit a 360 px screen.
            <li key={index} className="rounded-card border border-muted/30 bg-surface p-4">
              <p className="font-medium">{row.data}</p>
              <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted">Disimpan di</dt>
                <dd>{row.where}</dd>
                <dt className="text-muted">Untuk</dt>
                <dd>{row.purpose}</dd>
                <dt className="text-muted">Sampai kapan</dt>
                <dd>{row.until}</dd>
              </dl>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="youtube" title="Video YouTube">
        <p>
          Sebelum tombol putar ditekan, halaman pelajaran tidak menghubungi YouTube atau Google. Setelah tombol ditekan,
          browser memuat pemutar dari youtube.com dan youtube-nocookie.com. Sejak itu YouTube menerima permintaan dari
          browser, termasuk alamat IP dan informasi browser, dan memprosesnya menurut{' '}
          <a href="https://policies.google.com/privacy" className={LINK}>
            Kebijakan Privasi Google
          </a>
          .
        </p>
        <p>Huruf di situs ini disajikan dari situs ini sendiri, jadi membuka halaman tidak menghubungi Google Fonts.</p>
      </Section>

      <Section id="kamera" title="Kamera">
        <p>
          Latihan huruf lewat kamera belum tersedia. Saat hadir, kamera baru menyala setelah tombolnya ditekan, dan
          gambarnya diproses di perangkat ini. Gambar kamera tidak dikirim, disimpan, atau dicatat di server.
        </p>
      </Section>

      <Section id="hapus-data" title="Menghapus data">
        <p>
          Tombol ini menghapus progress dan pengaturan isyaread dari browser ini. Cara lainnya: hapus data situs ini lewat
          pengaturan browser.
        </p>
        <ClearLocalData />
      </Section>
    </PageContainer>
  );
}
