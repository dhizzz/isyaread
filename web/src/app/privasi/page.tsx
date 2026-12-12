import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PageContainer } from '@/components/page-container';
import { CHARACTER_SHORTCUTS_KEY } from '@/features/learn/shortcut-preference';
import { SYSTEM_PREFERENCE_KEY } from '@/features/learn/system-preference';
import { ClearLocalData } from '@/features/privacy/clear-local-data';
import { PROGRESS_KEY } from '@/features/progress/progress-store';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Privasi',
  description: 'Data apa yang disimpan isyaread, di mana disimpannya, dan cara menghapusnya.',
  path: '/privasi',
});

const LINK = 'underline underline-offset-4';
const UNTIL_CLEARED = 'Sampai dihapus lewat tombol di bawah atau data situs di browser dibersihkan';

type Row = { data: ReactNode; where: ReactNode; purpose: string; until: ReactNode };

function Key({ name }: { name: string }) {
  return <code className="text-sm [overflow-wrap:anywhere]">{name}</code>;
}

// Brief §18 inventory, limited to what exists today. Update this page when accounts start keeping progress (phase 2)
// or the webcam arrives (phase 4).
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
    data: 'Nama, alamat email, alamat foto profil, dan ID akun Google, hanya kalau kamu masuk dengan Google',
    where: 'Supabase, layanan akun yang dipakai isyaread',
    purpose: 'Masuk ke isyaread',
    until: 'Sampai akun dihapus. Menghapus akun dari situs ini belum bisa dilakukan',
  },
  {
    data: 'Nama tampilan, disalin dari nama Google saat akun dibuat',
    where: 'Supabase, tabel profil isyaread',
    purpose: 'Menampilkan namamu di header',
    until: 'Terhapus bersama akun',
  },
  {
    data: 'Cookie sesi masuk, hanya setelah kamu menekan Masuk dengan Google',
    where: (
      <>
        Browser ini, cookie <Key name="sb-…-auth-token" />, ditambah cookie sementara berakhiran{' '}
        <Key name="-code-verifier" /> selama proses masuk
      </>
    ),
    purpose: 'Menjaga kamu tetap masuk',
    until: 'Sampai kamu keluar atau cookie dihapus lewat pengaturan browser',
  },
  {
    data: 'Catatan permintaan dan aktivitas masuk ke layanan akun',
    where: 'Supabase',
    purpose: 'Operasional dan keamanan akun',
    until: (
      <>
        Mengikuti{' '}
        <a href="https://supabase.com/privacy" className={LINK}>
          kebijakan privasi Supabase
        </a>
      </>
    ),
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
        Ringkasnya: tanpa masuk, isyaread tidak memasang cookie dan menyimpan progress belajar hanya di browser ini.
        Masuk dengan Google tidak wajib. Kalau kamu masuk, Supabase menyimpan data akunmu dan browser menyimpan cookie
        sesi. isyaread tidak memakai alat analitik.
      </p>

      <Section id="data-disimpan" title="Data yang disimpan">
        <p>
          Progress dan pengaturan di browser ini tidak dikirim ke server isyaread. Cookie sesi masuk memang ikut dikirim di
          setiap permintaan, karena dari situlah server tahu kamu sudah masuk.
        </p>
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
          pengaturan browser. Tombol ini tidak mengeluarkanmu dari akun dan tidak menghapus akun. Untuk keluar, pakai
          tombol Keluar di header.
        </p>
        <ClearLocalData />
      </Section>
    </PageContainer>
  );
}
