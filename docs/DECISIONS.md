# Keputusan

Catatan keputusan proyek isyaread. Kode D (keputusan), U (usulan), dan Q (pertanyaan) melanjutkan [brief](BRIEF.md) bagian 3. Usulan brief yang diubah dicatat di sini beserta alasannya.

D8 sampai D16 diusulkan Claude Code dan disetujui Yudhis pada 2026-12-04.

## Jawaban pertanyaan brief

| Kode | Status | Jawaban |
| --- | --- | --- |
| Q1 | Dijawab | Nama aplikasi `isyaread`, sama dengan nama folder repo. Domain: bawaan Vercel. Nama internal tetap seperti di brief: paket `isyarat_ml` dan kunci `isyarat:v1:*` |
| Q2 | Dijawab | Mode tamu disetujui (U9) |
| Q3 | Terbuka | Diputuskan oleh audit F0-07. Default: SIBI, kecuali audit berkata lain |
| Q4 | Dijawab | Belum ada peninjau. Semua konten berlabel `belum ditinjau`. Peninjau dicari di F0-08 |
| Q5 | Terbuka | Dibutuhkan sebelum Fase 4. Default: hanya pemilik proyek, hasil dilaporkan sebagai terbatas |
| Q6 | Dijawab | Tidak menghasilkan uang, jadi paket Hobby Vercel tetap sesuai |

## Keputusan baru

| Kode | Keputusan | Alasan | Alternatif yang dipertimbangkan |
| --- | --- | --- | --- |
| D8 | Brief hasil ekspor dipindah ke `docs/BRIEF.md` tanpa perubahan isi. `CLAUDE.md` disalin apa adanya dari bagian 24 | Satu sumber kebenaran. sha256 sebelum dan sesudah dipindah sama: `1cae41d66b2ae6eeadf2c061a8046856d9788bf52a92a9bdb1fa8924420d9031` | Menyalin dan tetap menyimpan berkas asli di akar repo. Ditolak karena dua salinan bisa berbeda |
| D9 | Versi dikunci saat sebuah paket pertama kali dipasang, lalu dicatat di `docs/VERSIONS.md`. Ini mengganti kalimat bagian 7 "dikunci saat Fase 1 dan Fase 4 dimulai" | F0-03 sudah memasang paket Node dan F0-07 sudah memasang MediaPipe Python | Mengunci di awal Fase 1 dan Fase 4. Ditolak karena Fase 0 akan berjalan dengan versi yang tidak tercatat |
| D10 | Memakai pnpm workspace. `content` menjadi paket yang diimpor `web` dan `scripts` | `content/schema` dipakai bersama. pnpm sudah terpasang, dependensinya ketat, dan hemat disk | npm workspaces |
| D11 | Folder dibuat oleh tiket yang pertama mengisinya, tanpa `.gitkeep`. `web/` dibuat di F1-01 dan `supabase/` di F1-08. Ini tafsiran "struktur bagian 8 ada" di F0-01 | Git tidak menyimpan folder kosong, placeholder dilarang, dan `create-next-app` menolak folder yang sudah berisi | Membuat seluruh pohon bagian 8 di F0-01 dengan `.gitkeep` |
| D12 | Fase 0 hanya mengunduh 5 dataset gambar. Dua dataset video hanya dicatat lisensinya. Dataset diunduh satu per satu setelah ukurannya dicek, dan sisa disk dijaga minimal 10 GB (usulan) | Disk kosong 19 GB pada 2026-12-03. Versi 1 hanya huruf diam (U4), dan versi penuh dataset video SIBI butuh perjanjian pemakaian data | Mengunduh ketujuh kandidat. Memakai disk eksternal, yang belum tersedia |
| D13 | Pipeline `ml/` memakai Python 3.12 lewat `uv`, dikunci di `ml/.python-version`. `requirements.txt` dihasilkan `uv pip compile` | Pada 2026-12-03 wheel macOS arm64 untuk Python 3.12 tersedia di PyPI: mediapipe 1.2.3, torch 2.15.0, onnxruntime 1.32.0, onnx 1.23.2. Versinya tidak ikut berubah saat `brew upgrade` | Python 3.14 bawaan Homebrew. `venv` dengan pip-tools |
| D14 | `.gitignore` mengabaikan `.env*` kecuali `.env.example` | Pola `.env*` di bagian 8 ikut menangkap `.env.example`, padahal bagian 18 memintanya ada di repo | Menamai berkas contoh di luar pola `.env*` |
| D15 | Commit F0-01 ada di `main`. Tiket Fase 0 berikutnya dikerjakan di branch `phase-0`, satu commit per tiket, lalu digabung ke `main` setelah G0 lolos dan disetujui Yudhis. Remote GitHub diputuskan di F1-01 | `main` hanya berisi fase yang gerbangnya sudah lolos, dan produksi dideploy dari `main` | Commit langsung ke `main`. Satu branch per tiket |
| D16 | Diagram yang tidak ikut terekspor (tanda `embedded content` di bagian 6, 7, 13, dan 21) tidak dibuat ulang. Tabel di brief menjadi acuan | Isi diagram sudah tercakup tabel, dan membuat ulang berisiko tidak sama dengan aslinya | Menyalin artefak flowchart ke `docs/` sebagai Mermaid. Ditunda sampai README butuh diagram di F5-06 |

## Usulan baru

Usulan dibuat Claude Code atas delegasi Yudhis ("atur aja", 2026-12-04). Boleh diubah dengan alasan tertulis.

| Kode | Usulan | Alasan | Alternatif yang dipertimbangkan |
| --- | --- | --- | --- |
| U13 | Validator konten menambah aturan turunan dari brief: (1) maksimal 7 isyarat per pelajaran biasa (bagian 12); (2) `description` hanya boleh diisi setelah `community_reviewed` (bagian 4 aturan 5); (3) field internal `notes` untuk entri yang meragukan, tidak pernah tampil di UI; (4) pelajaran ulasan ditandai `"kind": "review"`, bebas dari batas 7, dan hanya memuat isyarat dari pelajaran sebelumnya di modul yang sama; (5) status selain `unreviewed` wajib punya `reviewer` dan `date`; (6) sistem isyarat harus cocok dengan nama berkas, folder modul, dan modul yang memakainya; (7) tiap pelajaran punya 1 sampai 3 tujuan (bagian 11); (8) field yang tidak dikenal ditolak | Aturan bagian 11 belum mencakup pelajaran ulasan (B1 punya ulasan A sampai Z, padahal batasnya 7 isyarat), dan klaim tinjauan tanpa nama serta tanggal tidak bisa dibuktikan (bagian 23). Field asing ditolak supaya salah ketik tidak lolos diam-diam | Hanya memakai aturan bagian 11 apa adanya. Menyimpan pelajaran ulasan di luar daftar pelajaran |
| U14 | Skrip `.ts` dijalankan langsung oleh Node lewat type stripping. Akibatnya: impor relatif memakai ekstensi `.ts`, impor tipe memakai `import type`, sintaks `enum`, namespace, dan parameter properties tidak dipakai, dan `scripts/` mengimpor `content/` lewat path relatif karena Node menolak berkas `.ts` di dalam `node_modules`. Di F1-01, `tsconfig` web perlu `allowImportingTsExtensions` dan Next.js perlu `transpilePackages` untuk `@isyaread/content` | Dokumentasi Node v26.8.1: type stripping berstatus Stable sejak v25.2.0 dan v24.12.0, aktif tanpa flag. Satu dependensi lebih sedikit | `tsx`. Disimpan sebagai cadangan kalau impor dari Next.js bermasalah |
| U15 | TypeScript 6.0.3, bukan 7.0.2 yang berlabel `latest` | Lihat [VERSIONS.md](VERSIONS.md). Next.js dan typescript-eslint masih memakai API JS TypeScript yang tidak ada di 7.0.2. Diperiksa ulang di F1-01 | TypeScript 7.0.2 |
| U16 | `check-videos` memakai endpoint oEmbed YouTube, tanpa API key dan tanpa dependensi baru. Hasilnya: `OK` (HTTP 200 dengan data oEmbed); `TIDAK DITEMUKAN` (400 atau 404); `DIBLOKIR` (401 atau 403); `DITOLAK` (4xx lain); `TIDAK BISA DICEK` (429, 5xx, galat jaringan, batas waktu 10 detik, atau HTTP 200 tanpa data oEmbed, setelah 3 percobaan). Exit code: 0 kalau semua OK, 1 kalau ada video bermasalah, 2 kalau sisanya hanya yang tidak bisa dicek. Konten yang belum valid ditolak. `--id` memeriksa video kandidat sebelum masuk `content/`. Jadwal mingguan dibuat bersama CI di F1-01 | Diverifikasi 2026-12-04: keenam video brief menjawab 200 dengan judul dan kanal. ID yang tidak ada menjawab 400 (`zzzzzzzzzz9`, `bad`) atau 404 (`fixtureVid0`), sama di dua percobaan. Galat jaringan tidak dilaporkan sebagai video mati supaya jadwal mingguan tidak membuat issue palsu. Batasan: 401 dan 403 belum pernah teramati, jadi artinya diambil dari semantik HTTP; blokir wilayah dan batas umur tidak terdeteksi | YouTube Data API v3. Bisa mendeteksi lebih banyak, tapi butuh API key dan kuota. Disimpan sebagai cadangan kalau oEmbed tidak cukup |
| U17 | Peninjau F0-08 ditawari honor dan kredit nama. Tarifnya ditanyakan dulu ke Pusbisindo, jadi belum ada angka yang dijanjikan. Nama peninjau hanya dicantumkan dengan izinnya, atau diganti nama lembaga. Kontak pertama lewat DM Instagram @pusbisindo dengan pesan pendek, lalu rincian dikirim lewat kanal yang mereka pilih | Brief bagian 4: waktu peninjau "sebaiknya dibayar atau minimal diberi kredit". Bagian 19: "Hargai waktu peninjau dengan imbalan yang pantas". Pada 2026-12-04 situs pusbisindo.org dirender JavaScript sehingga isinya tidak terbaca, dan email atau WhatsApp resmi tidak ditemukan lewat pencarian. Akun Instagram @pusbisindo tercantum bersama situs dan Telegram di [artikel GNFI](https://ceritakawan.goodnewsfromindonesia.id/belajar/belajar-bahasa-isyarat-di-pusbisindo-dari-pemula-hingga-mahir) tanggal 4 Februari 2025 | Kredit saja, batas minimum brief. Ditolak karena sama dengan meminta kerja tanpa bayaran. Email. Alamat resminya belum ditemukan |

## Pertanyaan terbuka baru

| Kode | Pertanyaan | Dibutuhkan sebelum | Default kalau belum dijawab |
| --- | --- | --- | --- |
| Q7 | Bagaimana status kunci pelajaran di Fase 1? US-02 butuh status lulus dan G1 butuh "menamatkan" pelajaran, padahal kuis baru ada di Fase 2 | F1-05 | Semua pelajaran terbit terbuka di Fase 1. Logika kunci masuk di F2-03. "Tamat" di G1 berarti semua isyarat pelajaran sudah ditandai `Sudah paham` |
| Q8 | Seberapa jauh skor dari klien bisa dipercaya? Soal dan kunci jawaban dibuat di klien, dan `mergeGuestProgress` menerima data `localStorage` | F2-03 | Server memvalidasi slug milik pelajaran, komposisi 7 + 3, dan transisi jadwal. Skor didokumentasikan sebagai progress pribadi, sama seperti hasil webcam |
| Q9 | Apakah tangan yang hilang sesaat termasuk "kedipan"? Bagian 13 dan 14 me-reset smoother saat tangan hilang, sedangkan uji di bagian 19 meminta kedipan 100 ms tidak mengulang hitungan | F4-09 | Tangan yang hilang paling lama `DROPOUT_TOLERANCE_MS` membekukan hitungan. Reset hanya terjadi setelah toleransi lewat |
| Q10 | Bagaimana membandingkan dua video (US-16) kalau hanya satu pemutar YouTube yang boleh aktif per layar (bagian 12)? | F3-03 | Dua pratinjau berdampingan, dan hanya satu pemutar yang dimuat pada satu waktu |
| Q11 | Bagaimana membatasi laporan tamu (5 per jam) tanpa menyimpan data baru seperti IP? | F3-04 | Akun: 5 laporan per jam. Tamu: satu batas bersama untuk semua laporan tamu per jam, tanpa menyimpan IP |
| Q12 | Bagaimana frasa pendek di pelajaran kosakata disimpan? Bagian 11 menyebut "frasa pendek untuk kosakata", tapi format konten hanya punya `words` untuk kata ejaan | F1-11 | Field baru `phrases`, berisi daftar urutan slug isyarat. `words` tetap khusus kata ejaan |
| Q13 | Dari mana angka "perkiraan menit" per pelajaran di daftar modul (bagian 9)? Format konten tidak punya field ini | F1-05 | Tidak ditampilkan sampai waktunya diukur saat uji pengguna. Sebelum itu, daftar modul menampilkan jumlah isyarat saja |
| Q14 | Di mana daftar "pasangan yang sering tertukar" untuk pengecoh kuis (bagian 12) disimpan? | F2-01 | Berkas `content/confusables/<sistem>.json`, diisi dari hasil kuis atau masukan peninjau. Sebelum terisi, pengecoh diambil acak dari modul yang sama |
