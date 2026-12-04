# Audit dataset huruf (F0-07)

**Status: draf.** Semua angka di bawah sudah dihitung, tetapi dua syarat gerbang butuh pemeriksaan manual: keragaman peraga, dan kecocokan dengan video pelajaran. Karena itu keputusannya masih usulan, dan G0 belum lolos.

Sumber angka:

- `ml/reports/audit/sibi.md` dan `ml/reports/audit/bisindo.md`, hasil `python -m isyarat_ml.audit` pada 2026-12-04. Dua kali dijalankan, angkanya sama.
- Daftar dataset, lisensi, dan sidik isi: [`docs/CREDITS.md`](../../docs/CREDITS.md). Metode hitung: U19 di [`docs/DECISIONS.md`](../../docs/DECISIONS.md).

Dataset yang diaudit: SIBI `xdn2gj38xf-v1` dan `yhsgmynccf-v1`, BISINDO `4xnkvr88tk-v1` dan `235c78xbmk-v2`. Kandidat `ywnjpbcz8m` (BISINDO, 8,55 GB) belum diunduh.

## Ringkasan gerbang

| Syarat (brief bagian 15) | SIBI | BISINDO |
| --- | --- | --- |
| Lisensi mengizinkan pemakaian dan karya turunan | Lolos, CC BY 4.0 | Lolos, CC BY 4.0 |
| 24 huruf statis tersedia | Lolos, 24 dari 24 | Lolos, 24 dari 24 |
| Minimal 150 gambar asli per huruf | **Gagal**: 60 per huruf | Lolos: terkecil 616 (Z). Korpus saja: terkecil 316 (Z) |
| Deteksi MediaPipe minimal 80% per huruf | Lolos: terendah 84% (P) | **Gagal kalau digabung**: 10 huruf di bawah 80%, terendah 60% (V). Per dataset: BISINDO DATASET 16 huruf di bawah 80%, terendah 42% (V). Korpus hanya V, 78% (39 dari 50) |
| Minimal 5 peraga, atau 2 dataset independen | Belum dicek | Belum dicek, lihat temuan 4 |
| Minimal 22 dari 24 huruf cocok dengan video pelajaran | Belum dicek | Belum dicek |

## Temuan

1. **Dua dataset SIBI berisi foto yang sama.** Ke-60 sumber per huruf di `yhsgmynccf-v1` cocok dengan foto di `xdn2gj38xf-v1` (jarak dHash paling banyak 6 bit). 31.949 gambar di `yhsgmynccf-v1` berasal dari 1.440 foto itu: salinan augmentasi, tempelan ke 5 latar, dan 8.640 berkas yang byte-nya identik dengan berkas lain di dataset yang sama. Jadi SIBI hanya punya satu sumber foto, yaitu 60 foto per huruf dengan latar hijau polos.
2. **BISINDO DATASET (`4xnkvr88tk-v1`) memakai kamera fisheye dengan peraga agak jauh**, sehingga tangan kecil di bingkai 640x480. Ini menjelaskan deteksi MediaPipe yang rendah. Contoh gambar gagal untuk tiap huruf ada di laporan BISINDO. Nama berkasnya membawa tanda batch (AR, 2, 3, atau tanpa tanda). Di lembar contoh huruf A terlihat beberapa orang berbeda di beberapa ruangan, sejalan dengan "seven participants" di deskripsi datasetnya. Kolom "adegan" (5 sampai 14 per huruf) mengelompokkan sesi atau tempat, bukan foto. Di lembar contoh huruf V, beberapa foto memuat orang kedua yang tidak sedang berisyarat. Dengan `num_hands` 2, tangan orang itu bisa terbaca sebagai tangan kedua. Jadi kalau dataset ini dipakai, perlu ada penyaring (misalnya hanya tangan terbesar atau yang paling dekat ke tengah), dan penyaring itu harus diputuskan dulu.
3. **Korpus BISINDO (`235c78xbmk-v2`) berisi frame video.** Ada 19.753 gambar, dengan 316 sampai 1.208 sumber per huruf. Sebagian frame punya salinan Roboflow, dan ada 1 duplikat persis. Wajah sudah diburamkan oleh pembuat dataset. Dari 12 sampel acak huruf V terlihat sekitar 7 orang yang tampak berbeda dari pakaian dan postur, di dua lokasi. Ini perkiraan mata dan perlu dicek ulang. Frame yang berurutan saling berkorelasi, jadi pembagian latih dan uji nanti harus per adegan atau per peraga, bukan per gambar.
4. **Independensi kedua dataset BISINDO belum pasti.** Tidak ada satu pun gambar yang terulang di antara keduanya. Tetapi keduanya berasal dari lingkungan Universitas Negeri Malang dengan penulis yang berbeda, jadi peraganya mungkin saja tumpang tindih.
5. **Label tangan dari MediaPipe tidak bisa diandalkan sendirian.** Di BISINDO ada gambar dua tangan yang keduanya diberi label sama (Left+Left atau Right+Right). Ekstraksi nanti tidak boleh mengurutkan tangan hanya dari label ini.
6. **Dataset gambar `ywnjpbcz8m` belum diunduh.** Menurut deskripsinya, dataset ini berisi sukarelawan dengan perangkat dan latar berbeda. Dataset ini bisa menjadi dataset BISINDO kedua yang lebih kuat daripada `4xnkvr88tk-v1`.

## Keputusan

Usulan, menunggu pemeriksaan manual:

- **SIBI tidak lolos** karena hanya punya 60 gambar asli per huruf dari satu sumber. Sesuai tabel keputusan brief, SIBI tetap punya materi dan kuis, tetapi latihan webcam SIBI ditunda. Rencana cadangannya: rekam data sendiri dengan persetujuan tertulis, atau cari dataset SIBI lain.
- **BISINDO menjadi sistem webcam pertama, kalau dua pemeriksaan manual lolos.** Ini membalik default Q3 (SIBI). Korpus menjadi data latih utama. `4xnkvr88tk-v1` dipakai sebagai uji lintas dataset, dengan kamera dan peraga yang berbeda, dan hanya gambar yang tangannya terdeteksi yang dipakai. Syarat deteksi dinilai per dataset latih, bukan gabungan.
- **Huruf V** gagal tipis di korpus (39 dari 50). Pilihannya: matikan V di latihan, atau putuskan setelah melihat lembar contohnya.

## Pemeriksaan manual yang tersisa

Lembar contoh untuk langkah 7 dibuat dengan `python -m isyarat_ml.audit_sheets --system bisindo` (atau `sibi`) di `ml/data/audit_sheets/<sistem>/<huruf>.png`. Isinya 5 contoh per huruf per dataset, dengan seed berbeda dari sampel MediaPipe. Lembar ini tidak di-commit.

| Pemeriksaan | Siapa | Butuh |
| --- | --- | --- |
| Bandingkan 5 contoh per huruf dengan video B1 ([Abjad A-Z, Surabaya](https://www.youtube.com/watch?v=YbIIcyWKX9k)): bentuk, jumlah tangan, arah. Tulis huruf yang tidak cocok | Yudhis | Waktu potong B1 dari F0-04 |
| Hitung peraga yang bisa dibedakan di korpus, dari lembar contoh beberapa huruf | Yudhis, dicek silang dengan catatan Claude Code di temuan 3 | Lembar contoh |
