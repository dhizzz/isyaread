import type { Metadata } from 'next';
import Link from 'next/link';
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

// Brief §18 inventory, limited to what exists today. Update this page when webcam sessions save results (F4-12).
const ROWS: Row[] = [
  {
    data: 'Progress belajar tanpa akun: pelajaran yang pernah dibuka dan skor terbaiknya, isyarat yang ditandai Sudah paham, 20 kuis terakhir, hitungan salah per isyarat, dan antrean ulang',
    where: (
      <>
        Browser ini, kunci <Key name={PROGRESS_KEY} />
      </>
    ),
    purpose: 'Status dan kunci pelajaran, hitungan sudah paham, kartu Lanjutkan, antrean ulang, dan halaman Progress',
    until: `${UNTIL_CLEARED}, atau sampai dipindahkan ke akun saat kamu masuk`,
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
    until: 'Sampai akun dihapus lewat halaman Akun',
  },
  {
    data: 'Progress belajar di akun: status pelajaran dan skor terbaik, tanda Sudah paham, setiap kuis beserta jawaban dan waktu jawab per soal, antrean ulang, zona waktu, dan tanda bahwa progress tamu sudah digabung',
    where: 'Supabase, tabel progress isyaread',
    purpose: 'Progress yang sama di setiap perangkat tempat kamu masuk, antrean ulang, dan halaman Progress',
    until: 'Terhapus bersama akun',
  },
  {
    data: 'Nama tampilan, disalin dari nama Google saat akun dibuat',
    where: 'Supabase, tabel profil isyaread',
    purpose: 'Menampilkan namamu di header',
    until: 'Terhapus bersama akun',
  },
  {
    data: 'Laporan isyarat yang kamu kirim: isyaratnya, alasan, catatan, waktu, dan ID akun kalau kamu sedang masuk',
    where: 'Supabase, tabel laporan isyaread',
    purpose: 'Memperbaiki konten kamus dan pelajaran, dan membatasi jumlah laporan per jam',
    until: 'Paling lama 12 bulan, atau lebih cepat kalau akunmu dihapus',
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
        Masuk dengan Google tidak wajib. Kalau kamu masuk, Supabase menyimpan data akun dan progress belajarmu, dan
        browser menyimpan cookie sesi. isyaread tidak memakai alat analitik.
      </p>

      <Section id="data-disimpan" title="Data yang disimpan">
        <p>
          Tanpa masuk, progress dan pengaturan di browser ini tidak dikirim ke server isyaread. Saat kamu masuk, progress
          tamu di browser ini dikirim sekali untuk digabung ke akun, lalu dihapus dari browser. Riwayat kuis dan hitungan
          salah dari mode tamu tidak ikut dipindahkan. Cookie sesi masuk ikut dikirim di setiap permintaan, karena dari
          situlah server tahu kamu sudah masuk.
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
          Kamera hanya dipakai di halaman Cek kamera. Kamera baru menyala setelah tombolnya ditekan, dan mati saat kamu
          menekan Matikan kamera atau meninggalkan halaman itu. Gambarnya diproses di perangkat ini, lalu dibuang begitu
          gambar berikutnya datang. Gambar kamera tidak dikirim, disimpan, atau dicatat di server. Latihan hurufnya
          sendiri belum tersedia.
        </p>
        <p>
          Titik tangan dibaca dengan MediaPipe buatan Google, yang berkasnya disajikan dari situs ini. MediaPipe mencoba
          mengirim metrik pemakaian ke Google. Situs ini memblokir pengiriman itu lewat aturan keamanan browser.
        </p>
      </Section>

      <Section id="hapus-data" title="Menghapus data">
        <p>
          Tombol ini menghapus progress dan pengaturan isyaread dari browser ini. Cara lainnya: hapus data situs ini lewat
          pengaturan browser. Tombol ini tidak mengeluarkanmu dari akun dan tidak menghapus akun. Untuk keluar, pakai
          tombol Keluar di header.
        </p>
        <ClearLocalData />
        <p>
          Kalau kamu masuk, halaman{' '}
          <Link href="/akun" className={LINK}>
            Akun
          </Link>{' '}
          bisa mengunduh semua data akunmu sebagai berkas JSON dan menghapus akun beserta semua progress di dalamnya.
        </p>
      </Section>
    </PageContainer>
  );
}
