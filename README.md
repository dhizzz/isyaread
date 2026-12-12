# isyaread

Web belajar BISINDO dan SIBI: materi video, kuis, kamus, progress, dan latihan huruf lewat webcam yang diproses di browser.

**Status:** Fase 1. Sudah ada modul video BISINDO B1 (abjad A sampai Z: lima pelajaran dan satu ulasan), dengan progress yang disimpan di browser. Login Google sudah ada tetapi tidak wajib, dan akun belum menyimpan progress. Kuis, kamus, dan latihan webcam belum ada. Semua isyarat belum ditinjau orang Tuli atau pengajar.

Spesifikasi lengkap ada di [docs/BRIEF.md](docs/BRIEF.md), dan keputusan proyek di [docs/DECISIONS.md](docs/DECISIONS.md).

## Menjalankan

Butuh Node dan pnpm sesuai [docs/VERSIONS.md](docs/VERSIONS.md).

```sh
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # uji unit
pnpm build && pnpm e2e
```

Tanpa pengaturan tambahan, situs berjalan untuk tamu saja: semua materi bisa dipakai dan progress disimpan di browser.

### Login Google (tidak wajib)

Butuh proyek Supabase dengan penyedia Google aktif, dan [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) untuk migrasi.

1. Salin `web/.env.example` ke `web/.env.local`, lalu isi ketiga nilainya. Berkas itu diabaikan git. Isi semuanya atau kosongkan semuanya: kalau hanya sebagian yang diisi, dev dan build berhenti dengan pesan yang menyebut variabelnya.
2. Jalankan migrasi dari akar repo:

   ```sh
   supabase login
   supabase link                         # pilih proyek, kata sandi database diketik di terminal
   supabase db push --remote --dry-run   # lihat migrasi yang akan dijalankan
   supabase db push --remote
   ```

3. Jalankan `pnpm dev`, lalu buka http://localhost:3000 (bukan 127.0.0.1, supaya cookie login cocok dengan `NEXT_PUBLIC_SITE_URL`).

Keputusan dan batasannya ada di U32 dan Q18 di [docs/DECISIONS.md](docs/DECISIONS.md).

## Deploy ke Vercel

Situs produksi: https://isyaread.vercel.app, dari proyek Vercel `isyaread` yang dibuat 2026-12-12 (U34).

Pengaturan proyek:

- **Root Directory:** `web`. Berkas di luar folder itu ikut build, karena build membaca `content/` dan `scripts/`.
- **Framework dan Node:** Next.js, Node 26.x.
- **Env:** `ENABLE_EXPERIMENTAL_COREPACK=1` untuk produksi dan pratinjau, supaya Vercel memakai pnpm dari `packageManager`. Variabel Supabase tidak diisi, jadi produksi berjalan tanpa login (Q18).
- **Git:** repo tersambung ke GitHub dengan branch produksi `main`. Push ke branch lain membuat deploy pratinjau, yang hanya bisa dibuka setelah login Vercel.

Selama Fase 1, `main` belum berisi `web/` (D15), jadi deploy produksi dikirim manual dari salinan bersih `phase-1` dengan [Vercel CLI](https://vercel.com/docs/cli):

```sh
mkdir /tmp/isyaread-deploy && git archive phase-1 | tar -x -C /tmp/isyaread-deploy
cd /tmp/isyaread-deploy
vercel link --yes --project isyaread
rm .env.local          # dibuat vercel link, berisi token OIDC; tidak perlu disimpan
vercel deploy --prod
```

`git archive` hanya membawa berkas yang terlacak git, jadi dataset di `ml/data/` dan `.env.local` milik repo tidak ikut terunggah.

Cara lain: di dashboard, ubah **Settings > Environments > Production > Branch Tracking** ke `phase-1`, maka setiap push ke `phase-1` langsung menjadi deploy produksi. Setelah G1 lolos dan `phase-1` digabung ke `main`, deploy produksi kembali mengikuti `main`.

## Kredit

Daftar lengkap, termasuk sitasi dan teks lisensi, ada di [docs/CREDITS.md](docs/CREDITS.md) dan di halaman `/tentang`.

**Video.** [Belajar Bisindo - Abjad A-Z](https://www.youtube.com/watch?v=YbIIcyWKX9k) oleh Egy Arganatha, diputar lewat pemutar YouTube. Video tidak diunduh atau diunggah ulang.

**Dataset** (semuanya [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Berkas dataset tidak diubah. Gambarnya tidak disimpan di repo dan tidak ditampilkan di web.

- Raden, Arya; ASSHAFI, MUHAMMAD (2026). [BISINDO DATASET](https://doi.org/10.17632/4xnkvr88tk.1). Mendeley Data, V1.
- Nur Hayati, lilis; Handayani, Anik Nur; Irianto, Wahyu Sakti Gunawan; Asmara, Rosa Andrie; Indra, Dolly (2025). [A Multimodal BISINDO Corpus: Annotated Images and Videos for Indonesian Sign Language Hand Gesture Recognition](https://doi.org/10.17632/235c78xbmk.2). Mendeley Data, V2.
- Handayani, Anik Nur; Azizah, Desi Fatkhi (2026). [SIBI Indonesian Sign Language Alphabet Image Dataset for Hand Gesture Recognition](https://doi.org/10.17632/xdn2gj38xf.1). Mendeley Data, V1.
- Andriyanto, Teguh (2024). [Labeled Official Indonesian Sign Language (SIBI) Alphabet](https://doi.org/10.17632/yhsgmynccf.1). Mendeley Data, V1.

**Huruf dan model.** Plus Jakarta Sans oleh Tokotype (SIL Open Font License 1.1). MediaPipe Hand Landmarker oleh Google (Apache-2.0).
