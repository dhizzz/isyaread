# isyaread

Web belajar BISINDO dan SIBI: materi video, kuis, kamus, progress, dan latihan huruf lewat webcam yang diproses di browser.

**Status:** Fase 1. Sudah ada modul video BISINDO B1 (abjad A sampai Z: lima pelajaran dan satu ulasan), dengan progress yang disimpan di browser. Kuis, kamus, login, dan latihan webcam belum ada. Semua isyarat belum ditinjau orang Tuli atau pengajar.

Spesifikasi lengkap ada di [docs/BRIEF.md](docs/BRIEF.md), dan keputusan proyek di [docs/DECISIONS.md](docs/DECISIONS.md).

## Menjalankan

Butuh Node dan pnpm sesuai [docs/VERSIONS.md](docs/VERSIONS.md).

```sh
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # uji unit
pnpm build && pnpm e2e
```

## Kredit

Daftar lengkap, termasuk sitasi dan teks lisensi, ada di [docs/CREDITS.md](docs/CREDITS.md) dan di halaman `/tentang`.

**Video.** [Belajar Bisindo - Abjad A-Z](https://www.youtube.com/watch?v=YbIIcyWKX9k) oleh Egy Arganatha, diputar lewat pemutar YouTube. Video tidak diunduh atau diunggah ulang.

**Dataset** (semuanya [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Berkas dataset tidak diubah. Gambarnya tidak disimpan di repo dan tidak ditampilkan di web.

- Raden, Arya; ASSHAFI, MUHAMMAD (2026). [BISINDO DATASET](https://doi.org/10.17632/4xnkvr88tk.1). Mendeley Data, V1.
- Nur Hayati, lilis; Handayani, Anik Nur; Irianto, Wahyu Sakti Gunawan; Asmara, Rosa Andrie; Indra, Dolly (2025). [A Multimodal BISINDO Corpus: Annotated Images and Videos for Indonesian Sign Language Hand Gesture Recognition](https://doi.org/10.17632/235c78xbmk.2). Mendeley Data, V2.
- Handayani, Anik Nur; Azizah, Desi Fatkhi (2026). [SIBI Indonesian Sign Language Alphabet Image Dataset for Hand Gesture Recognition](https://doi.org/10.17632/xdn2gj38xf.1). Mendeley Data, V1.
- Andriyanto, Teguh (2024). [Labeled Official Indonesian Sign Language (SIBI) Alphabet](https://doi.org/10.17632/yhsgmynccf.1). Mendeley Data, V1.

**Huruf dan model.** Plus Jakarta Sans oleh Tokotype (SIL Open Font License 1.1). MediaPipe Hand Landmarker oleh Google (Apache-2.0).
