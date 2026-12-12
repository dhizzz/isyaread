# Kredit

Sumber pihak ketiga yang dipakai atau dipertimbangkan isyaread. Atribusi di sini disalin ke halaman `/tentang` dan README (brief bagian 15).

Data diambil dari API publik Mendeley Data (`https://data.mendeley.com/public-api/datasets/<id>`) pada 2026-12-04. Nama penulis ditulis persis seperti di metadata.

## Dataset yang diunduh

Keempat dataset diunduh manual dari halaman resminya pada 2026-12-04. Isinya disimpan utuh di `ml/data/raw/<kunci>/`, yang tidak ikut di-commit. SHA-256 tiap berkas cocok dengan daftar berkas resmi Mendeley. Sidik isi adalah SHA-256 dari manifest semua berkas (U19), dan dicek ulang setiap kali audit dijalankan.

**Perubahan:** berkas dataset tidak diubah. Gambar tidak masuk repo dan tidak ditampilkan di web. Yang nanti disimpan hanya titik tangan hasil MediaPipe dan angka audit.

### SIBI Indonesian Sign Language Alphabet Image Dataset for Hand Gesture Recognition

- Pembuat: Anik Nur Handayani, Desi Fatkhi Azizah (State University of Malang)
- Versi 1, terbit 2026-06-04, lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Tautan: <https://data.mendeley.com/datasets/xdn2gj38xf/1>
- Kunci lokal: `xdn2gj38xf-v1`. 1.440 berkas

Sitasi:

> Handayani, Anik Nur; Azizah, Desi Fatkhi (2026). SIBI Indonesian Sign Language Alphabet Image Dataset for Hand Gesture Recognition. Mendeley Data, V1. https://doi.org/10.17632/xdn2gj38xf.1

### Labeled Official Indonesian Sign Language (SIBI) Alphabet

- Pembuat: Teguh Andriyanto (Universitas Negeri Malang)
- Versi 1, terbit 2024-05-22, lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Tautan: <https://data.mendeley.com/datasets/yhsgmynccf/1>
- Kunci lokal: `yhsgmynccf-v1`. 63.899 berkas: 31.949 gambar dan 31.950 label YOLO

Sitasi:

> Andriyanto, Teguh (2024). Labeled Official Indonesian Sign Language (SIBI) Alphabet. Mendeley Data, V1. https://doi.org/10.17632/yhsgmynccf.1

### BISINDO DATASET

- Pembuat: Arya Raden, MUHAMMAD ASSHAFI (State University of Malang)
- Versi 1, terbit 2026-07-03, lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Tautan: <https://data.mendeley.com/datasets/4xnkvr88tk/1>
- Kunci lokal: `4xnkvr88tk-v1`. 8.040 berkas

Sitasi:

> Raden, Arya; ASSHAFI, MUHAMMAD (2026). BISINDO DATASET. Mendeley Data, V1. https://doi.org/10.17632/4xnkvr88tk.1

### A Multimodal BISINDO Corpus: Annotated Images and Videos for Indonesian Sign Language Hand Gesture Recognition

- Pembuat: lilis Nur Hayati, Anik Nur Handayani, Wahyu Sakti Gunawan Irianto, Rosa Andrie Asmara, Dolly Indra (Politeknik Negeri Malang, Universitas Muslim Indonesia, Universitas Negeri Malang)
- Versi 2, terbit 2025-12-15, lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Tautan: <https://data.mendeley.com/datasets/235c78xbmk/2>
- Kunci lokal: `235c78xbmk-v2`. 39.514 berkas: 19.753 gambar, anotasi Pascal VOC, dan 8 video. Zip unduhan yang isinya sama dengan folder hasil ekstrak tidak disimpan

Sitasi:

> Nur Hayati, lilis; Handayani, Anik Nur; Irianto, Wahyu Sakti Gunawan; Asmara, Rosa Andrie; Indra, Dolly (2025). A Multimodal BISINDO Corpus: Annotated Images and Videos for Indonesian Sign Language Hand Gesture Recognition. Mendeley Data, V2. https://doi.org/10.17632/235c78xbmk.2

## Kandidat yang belum diunduh

Semua berlisensi CC BY 4.0 menurut metadata Mendeley.

| Dataset | Pembuat | Versi dan terbit | Isi menurut API | Status |
| --- | --- | --- | --- | --- |
| [BISINDO Indonesian Sign Language: Alphabet Image Data](https://data.mendeley.com/datasets/ywnjpbcz8m/1), DOI `10.17632/ywnjpbcz8m.1` | Samuel Ady Sanjaya (Universitas Multimedia Nusantara) | V1, 2024-10-18 | 16.923 berkas, 8,55 GB, versi asli dan terkompresi | Belum diunduh. Menurut deskripsinya, gambar diambil dari sukarelawan dengan perangkat dan latar berbeda |
| [BISINDO Video Dataset](https://data.mendeley.com/datasets/f33k9w86wr/3), DOI `10.17632/f33k9w86wr.3` | Tito Sugiharto (Telkom University, Universitas Kuningan) | V3, 2026-06-30 | 2.113 berkas, 0,11 GB | Hanya dicatat (D12). Cadangan untuk huruf bergerak dan kata |
| [Indonesian Sign Language System (SIBI) Dataset](https://data.mendeley.com/datasets/44pbrbsnkh/3), DOI `10.17632/44pbrbsnkh.3` | I Dewa Made Bayu Atmaja Darmawan, Linawati Linawati, Gede Sukadarmika, Ni Made Ary Esta Dewi Wirastuti, Reza Pulungan (Universitas Gadjah Mada, Universitas Udayana) | V3, 2024-08-13 | 161 berkas, 0,13 GB. Deskripsinya: rekaman 20 peraga, tetapi karena alasan etika repositori hanya memuat sampel | Hanya dicatat (D12) |

## Teks lisensi CC BY 4.0

Ringkasan dari metadata Mendeley, disalin apa adanya:

> You can share, copy and modify this dataset so long as you give appropriate credit, provide a link to the CC BY license, and indicate if changes were made, but you may not do so in a way that suggests the rights holder has endorsed you or your use of the dataset. Note that further permission may be required for any content within the dataset that is identified as belonging to a third party.

Teks hukum lengkap: <https://creativecommons.org/licenses/by/4.0/legalcode>

## Model

| Berkas | Pembuat | Lisensi | Sumber |
| --- | --- | --- | --- |
| `hand_landmarker.task` (float16, versi 1) | Google, MediaPipe | Apache-2.0 menurut [model card Hugging Face](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full) | Lihat [VERSIONS.md](VERSIONS.md#model) |

## Font

| Font | Pembuat | Lisensi | Sumber |
| --- | --- | --- | --- |
| Plus Jakarta Sans | Tokotype. "Copyright 2020 The Plus Jakarta Sans Project Authors" | SIL Open Font License 1.1 (OFL) | [Google Fonts `ofl/plusjakartasans`](https://github.com/google/fonts/tree/main/ofl/plusjakartasans) (`METADATA.pb` dan `OFL.txt`, dicek 2026-12-11). Proyek asli: <https://github.com/tokotype/PlusJakartaSans> |

Font diambil lewat `next/font/google` saat build dan disajikan dari domain situs ini, jadi browser pengunjung tidak menghubungi Google.
