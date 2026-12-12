# Gerbang fase

Hanya hasil yang sudah terbukti yang dicatat di sini. Syarat diambil dari brief bagian 21.

## G0: konten dan data

**Diperiksa 2026-12-11 di cabang `phase-0`. Hasil: lolos.**

| Syarat | Uji | Hasil | Status |
| --- | --- | --- | --- |
| 26 entri B1 punya waktu potong | `pnpm validate:content`, lalu skrip yang mencocokkan `content/signs/bisindo.json` dengan CSV sumber | `Konten valid: 26 isyarat, 1 modul.` 26 dari 26 entri cocok dengan CSV dan tidak ada waktu yang kosong. 17 huruf memakai dua tangan, 9 satu tangan. Huruf bergerak: J, R, Z | Lolos |
| Audit memutuskan sistem webcam pertama atau rencana cadangan | Membaca [`ml/reports/data_audit.md`](../ml/reports/data_audit.md) | Diputuskan 2026-12-04: BISINDO menjadi sistem webcam pertama. SIBI ditunda, dengan rencana cadangan | Lolos |

Pemeriksaan lain yang dijalankan pada tanggal yang sama:

- `pnpm test`: 6 berkas, 56 tes lolos.
- `pnpm typecheck`: tanpa galat.
- `pnpm check:videos`: `1 video dicek: 1 ok, 0 bermasalah, 0 tidak bisa dicek.`

### Asal waktu potong B1

- **Penanda:** Yudhis, dengan menonton [video B1](https://www.youtube.com/watch?v=YbIIcyWKX9k). Waktunya dicatat dengan ketelitian 0,5 detik, bukan lewat `pnpm mark:cuts`.
- **Cara impor:** `pnpm import:cuts <csv> --video YbIIcyWKX9k`. Kolom catatan dikosongkan sebelum impor, karena berisi deskripsi bentuk tangan yang belum diperiksa peninjau (brief bagian 4, aturan isi 5).
- **Yang belum diperiksa:** Claude Code tidak menonton video, jadi ketepatan tiap potongan belum dicek. Pemeriksaan pertama dilakukan saat klip tampil di halaman pelajaran (Fase 1). Klip yang meleset dicatat dan diperbaiki lewat CSV baru.

### Catatan

- **Z bergerak:** impor mengubah `isMotion` Z dari `false` menjadi `true`, mengikuti tanda dari Yudhis. Dampaknya ke latihan webcam belum diputuskan (Q15).
- **Pelajaran B1:** semua masih `published: false`. Menerbitkannya bukan bagian dari G0.
- **Peninjau (F0-08):** tiket Fase 0 ini bukan syarat G0. DM ke @pusbisindo belum dikirim, dan semua konten tetap berlabel `belum ditinjau`.

## G1: materi

**Diperiksa 2026-12-12 di cabang `phase-1`. Hasil: lolos.**

| Syarat | Uji | Hasil | Status |
| --- | --- | --- | --- |
| Web sudah online | Deploy produksi ke https://isyaread.vercel.app, lalu cek semua halaman dan pemutaran video (U34) | Semua halaman 200, video A di B1 terputar dari YouTube asli tanpa galat | Lolos |
| axe tanpa temuan serius | `pnpm e2e` di CI (semua halaman, mode terang dan gelap), ditambah axe di halaman pelajaran produksi | CI `phase-1` hijau. Axe di produksi: tidak ada temuan | Lolos |
| Orang baru menemukan pelajaran dan menamatkan B1 huruf A sampai E dalam uji 5 menit | Uji pengguna oleh Yudhis dengan satu orang yang belum pernah melihat situs, di https://isyaread.vercel.app | Dilaporkan Yudhis 2026-12-12: penguji menemukan pelajaran dan menamatkan B1 huruf A sampai E dalam 5 menit. Waktu persisnya dan kendala per langkah tidak dicatat | Lolos |

### Catatan

- **F1-11 (B2 sampai B4):** belum selesai. Brief tidak menjadikannya syarat G1. Tiket ini menunggu Yudhis menandai potongan video, dan video B3 perlu dicek ulang karena judulnya "#3 KATA SIFAT".
- **Login:** jalan di lokal (U32), tetapi mati di produksi sampai hapus akun ada (Q18).
