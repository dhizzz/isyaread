# Audit dataset huruf (F0-07)

**Status: diputuskan pada 2026-12-04.** BISINDO menjadi sistem webcam pertama dengan 23 huruf. SIBI belum lolos. Pada 2026-12-11, Z ditandai bergerak di video B1, jadi daftar 23 huruf ini menunggu Q15 (temuan 8). Hasil G0 dicatat di [`docs/GATES.md`](../../docs/GATES.md).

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
| Deteksi MediaPipe minimal 80% per huruf | Lolos: terendah 84% (P) | **Gagal kalau digabung**: 10 huruf di bawah 80%, terendah 60% (V). Per dataset: BISINDO DATASET 16 huruf di bawah 80%, terendah 42% (V). Korpus hanya V, 78% (39 dari 50). Dinilai pada data latih (U20): lolos untuk 23 huruf, V dimatikan |
| Minimal 5 peraga, atau 2 dataset independen | Tidak dinilai, karena syarat jumlah sudah gagal | Lolos menurut perkiraan: korpus memuat setidaknya 8 orang yang tampak berbeda (temuan 3) |
| Minimal 22 dari 24 huruf cocok dengan video pelajaran | Tidak dinilai | Lolos: Yudhis menyatakan "cocok semua" setelah menonton video B1 (temuan 7) |

## Temuan

1. **Dua dataset SIBI berisi foto yang sama.** Ke-60 sumber per huruf di `yhsgmynccf-v1` cocok dengan foto di `xdn2gj38xf-v1` (jarak dHash paling banyak 6 bit). 31.949 gambar di `yhsgmynccf-v1` berasal dari 1.440 foto itu: salinan augmentasi, tempelan ke 5 latar, dan 8.640 berkas yang byte-nya identik dengan berkas lain di dataset yang sama. Jadi SIBI hanya punya satu sumber foto, yaitu 60 foto per huruf dengan latar hijau polos.
2. **BISINDO DATASET (`4xnkvr88tk-v1`) memakai kamera fisheye dengan peraga agak jauh**, sehingga tangan kecil di bingkai 640x480. Ini menjelaskan deteksi MediaPipe yang rendah. Contoh gambar gagal untuk tiap huruf ada di laporan BISINDO. Nama berkasnya membawa tanda batch (AR, 2, 3, atau tanpa tanda). Di lembar contoh huruf A terlihat beberapa orang berbeda di beberapa ruangan, sejalan dengan "seven participants" di deskripsi datasetnya. Kolom "adegan" (5 sampai 14 per huruf) mengelompokkan sesi atau tempat, bukan foto. Di lembar contoh huruf V, beberapa foto memuat orang kedua yang tidak sedang berisyarat. Dengan `num_hands` 2, tangan orang itu bisa terbaca sebagai tangan kedua. Jadi kalau dataset ini dipakai, perlu ada penyaring (misalnya hanya tangan terbesar atau yang paling dekat ke tengah), dan penyaring itu harus diputuskan dulu.
3. **Korpus BISINDO (`235c78xbmk-v2`) berisi frame video.** Ada 19.753 gambar, dengan 316 sampai 1.208 sumber per huruf. Sebagian frame punya salinan Roboflow, dan ada 1 duplikat persis. Wajah sudah diburamkan oleh pembuat dataset. Dari 60 gambar di lembar contoh 12 huruf (A B D G H K M P S T W Y), Claude Code melihat setidaknya 8 orang yang tampak berbeda dari pakaian, jilbab, dan postur, di dua lokasi. Ini perkiraan mata, bukan ID peraga, karena satu orang bisa saja berganti baju. Tetapi beberapa perempuan dan laki-laki dengan perawakan yang jelas berbeda membuat angka 5 tetap terlampaui. Frame yang berurutan saling berkorelasi, jadi pembagian latih dan uji nanti harus per adegan atau per peraga, bukan per gambar.
4. **Independensi kedua dataset BISINDO belum pasti.** Tidak ada satu pun gambar yang terulang di antara keduanya. Tetapi keduanya berasal dari lingkungan Universitas Negeri Malang dengan penulis yang berbeda, jadi peraganya mungkin saja tumpang tindih.
5. **Label tangan dari MediaPipe tidak bisa diandalkan sendirian.** Di BISINDO ada gambar dua tangan yang keduanya diberi label sama (Left+Left atau Right+Right). Ekstraksi nanti tidak boleh mengurutkan tangan hanya dari label ini.
6. **Dataset gambar `ywnjpbcz8m` belum diunduh.** Menurut deskripsinya, dataset ini berisi sukarelawan dengan perangkat dan latar berbeda. Dataset ini bisa menjadi dataset BISINDO kedua yang lebih kuat daripada `4xnkvr88tk-v1`.
7. **Kecocokan dengan video B1 dinilai Yudhis.** Pada 2026-12-04, Yudhis menonton [video B1](https://www.youtube.com/watch?v=YbIIcyWKX9k) bersama lembar contoh dan menyatakan "cocok semua". Rincian per huruf dan per dataset tidak dicatat, jadi hasil ini dicatat sebagai 24 dari 24 menurut pernyataan tersebut.
8. **Z ditandai bergerak di video B1.** Pada 2026-12-11, saat mengisi waktu potong (F0-04), Yudhis menandai J, R, dan Z sebagai huruf bergerak. Brief bagian 15 hanya menyebut J dan R untuk BISINDO. Kalau Z memang diperagakan dengan gerakan, Z tidak cocok untuk latihan huruf diam. Keputusannya ditunda ke Q15 di [`docs/DECISIONS.md`](../../docs/DECISIONS.md).

## Keputusan

- **BISINDO menjadi sistem webcam pertama** (Q3 dijawab). Korpus `235c78xbmk-v2` menjadi data latih utama. `4xnkvr88tk-v1` dipakai sebagai uji lintas dataset karena kamera dan peraganya berbeda, dan hanya gambar yang tangannya terdeteksi yang dipakai. Sebelum dataset ini dipakai, perlu diputuskan penyaring untuk orang kedua di bingkai (temuan 2).
- **Huruf V dimatikan di latihan webcam versi 1** karena deteksinya di korpus 39 dari 50, di bawah 80% (U20). Latihan webcam BISINDO memakai 23 huruf: A B C D E F G H I K L M N O P Q S T U W X Y Z. V tetap diajarkan lewat video dan kuis.
- **SIBI tidak lolos**, karena hanya punya 60 gambar asli per huruf dari satu sumber. Sesuai tabel keputusan brief, SIBI tetap punya materi dan kuis, tetapi latihan webcam SIBI ditunda. Rencana cadangannya: rekam data sendiri dengan persetujuan tertulis, atau cari dataset SIBI lain.
- **Pembagian latih dan uji** dilakukan per adegan atau per peraga, bukan per gambar, karena frame video yang berurutan saling berkorelasi (temuan 3).

## Cara mengulang

Dari `ml/`:

- `.venv/bin/python -m isyarat_ml.audit --system bisindo` (atau `sibi`): menghitung ulang angka, dan keluar dengan kode 1 kalau sidik isi dataset berubah.
- `.venv/bin/python -m isyarat_ml.audit_sheets --system bisindo`: membuat lembar contoh di `ml/data/audit_sheets/<sistem>/<huruf>.png`, berisi 5 contoh per huruf per dataset dengan seed berbeda dari sampel MediaPipe. Lembar ini tidak di-commit.
