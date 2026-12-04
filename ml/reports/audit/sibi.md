# Audit dataset SIBI

Dibuat oleh `python -m isyarat_ml.audit --system sibi` pada 2026-12-04. Angka di sini hasil hitungan skrip, bukan isian tangan. Keputusan audit ada di `ml/reports/data_audit.md`.

- Huruf dalam cakupan versi 1: A B C D E F G H I K L M N O P Q R S T U V W X Y
- Sumber: foto atau frame unik menurut nama berkas. Salinan augmentasi, salinan Roboflow, dan tempelan latar dihitung sebagai sumbernya
- Terulang: sumber yang dHash-nya berjarak paling banyak 6 dari 64 bit dari sumber di dataset sebelumnya dalam tabel ini
- Adegan: sumber yang dirangkai berantai dengan jarak dHash yang sama di dalam satu dataset. Kalau tangan kecil di gambar, hash ini didominasi latar, jadi adegan berarti sesi atau tempat, bukan foto
- Sampel MediaPipe: 50 gambar per huruf per dataset dari wakil tiap sumber, seed 42, model `hand_landmarker.task` SHA-256 `fbc2a30080c3…`, num_hands 2. Label tangan adalah keluaran mentah MediaPipe

## Berkas

| Dataset | Berkas | Bukan gambar | Tak dikenali | Rusak | EXIF diputar | Duplikat persis | Ukuran terbanyak |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [xdn2gj38xf-v1](https://data.mendeley.com/datasets/xdn2gj38xf/1) | 1440 | 0 | 0 | 0 | 0 | 0 | 900x900 (1440) |
| [yhsgmynccf-v1](https://data.mendeley.com/datasets/yhsgmynccf/1) | 63899 | 31950 | 0 | 0 | 0 | 8640 | 640x640 (31949) |

Sidik isi (SHA-256 manifest semua berkas, U19):

- xdn2gj38xf-v1: `6f2514822ffa7dcf81abf3cc29f015bd142f882ec1b92095db0c599ea90c517d`, cocok dengan catatan
- yhsgmynccf-v1: `05522f2d2a6984646be0c5d0c11078d7f8f7d22ef9c704dc085e5548cd6ab91e`, cocok dengan catatan

## Kelompok dari nama berkas

- xdn2gj38xf-v1: 1440 gambar, 1440 bukan augmentasi atau salinan. Kelompok: (tanpa tanda) 1440
- yhsgmynccf-v1: 31949 gambar, 1440 bukan augmentasi atau salinan. Kelompok: (tanpa tanda) 5310, bg_01 5328, bg_02 5312, bg_03 5342, bg_04 5323, bg_05 5334

## Per huruf

Tiap sel dataset berisi berkas / sumber / terulang / adegan.

| Huruf | Cakupan | xdn2gj38xf-v1 | yhsgmynccf-v1 | Gambar asli | Deteksi xdn2gj38xf-v1 | Deteksi yhsgmynccf-v1 | Deteksi gabungan | Tangan 0/1/2 | Label tangan |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | ya | 60 / 60 / 0 / 45 | 1332 / 60 / 60 / 46 | 60 | 49/50 | 49/50 | 98% | 2/98/0 | Left 98 |
| B | ya | 60 / 60 / 0 / 48 | 1332 / 60 / 60 / 48 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| C | ya | 60 / 60 / 0 / 52 | 1332 / 60 / 60 / 53 | 60 | 49/50 | 49/50 | 98% | 2/98/0 | Left 85, Right 13 |
| D | ya | 60 / 60 / 0 / 55 | 1332 / 60 / 60 / 54 | 60 | 49/50 | 48/50 | 97% | 3/97/0 | Left 81, Right 16 |
| E | ya | 60 / 60 / 0 / 42 | 1332 / 60 / 60 / 42 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| F | ya | 60 / 60 / 0 / 48 | 1314 / 60 / 60 / 48 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| G | ya | 60 / 60 / 0 / 41 | 1332 / 60 / 60 / 40 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 91, Right 9 |
| H | ya | 60 / 60 / 0 / 42 | 1331 / 60 / 60 / 45 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| I | ya | 60 / 60 / 0 / 45 | 1332 / 60 / 60 / 43 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| K | ya | 60 / 60 / 0 / 46 | 1332 / 60 / 60 / 45 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 98, Right 2 |
| L | ya | 60 / 60 / 0 / 47 | 1332 / 60 / 60 / 47 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 94, Right 6 |
| M | ya | 60 / 60 / 0 / 42 | 1332 / 60 / 60 / 43 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 98, Right 2 |
| N | ya | 60 / 60 / 0 / 42 | 1332 / 60 / 60 / 44 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 98, Right 2 |
| O | ya | 60 / 60 / 0 / 49 | 1332 / 60 / 60 / 49 | 60 | 49/50 | 48/50 | 97% | 3/97/0 | Left 88, Right 9 |
| P | ya | 60 / 60 / 0 / 53 | 1332 / 60 / 60 / 52 | 60 | 42/50 | 42/50 | 84% | 16/84/0 | Left 82, Right 2 |
| Q | ya | 60 / 60 / 0 / 48 | 1332 / 60 / 60 / 47 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 81, Right 19 |
| R | ya | 60 / 60 / 0 / 42 | 1332 / 60 / 60 / 42 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| S | ya | 60 / 60 / 0 / 48 | 1332 / 60 / 60 / 48 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| T | ya | 60 / 60 / 0 / 51 | 1332 / 60 / 60 / 51 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| U | ya | 60 / 60 / 0 / 47 | 1332 / 60 / 60 / 46 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| V | ya | 60 / 60 / 0 / 51 | 1332 / 60 / 60 / 49 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| W | ya | 60 / 60 / 0 / 47 | 1332 / 60 / 60 / 51 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |
| X | ya | 60 / 60 / 0 / 47 | 1332 / 60 / 60 / 46 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 88, Right 12 |
| Y | ya | 60 / 60 / 0 / 49 | 1332 / 60 / 60 / 50 | 60 | 50/50 | 50/50 | 100% | 0/100/0 | Left 100 |

## Syarat gerbang yang bisa dihitung

| Syarat | Ambang | Hasil | Status |
| --- | --- | --- | --- |
| Huruf statis tersedia | 24 dari 24 | 24 dari 24 | lolos |
| Gambar asli per huruf | minimal 150 | terkecil 60; kurang: A (60), B (60), C (60), D (60), E (60), F (60), G (60), H (60), I (60), K (60), L (60), M (60), N (60), O (60), P (60), Q (60), R (60), S (60), T (60), U (60), V (60), W (60), X (60), Y (60) | gagal |
| Deteksi MediaPipe per huruf, gabungan | minimal 80% | terendah 84% | lolos |
| Deteksi MediaPipe per dataset | sebagai rincian | xdn2gj38xf-v1 terendah 84% (P), 0 huruf di bawah ambang; yhsgmynccf-v1 terendah 84% (P), 0 huruf di bawah ambang | - |
| Keragaman peraga | 5 peraga atau 2 dataset independen | perlu dicek manual | - |
| Cocok dengan video pelajaran | 22 dari 24 | perlu dicek manual | - |

Gambar asli dari frame video atau foto beruntun saling berkorelasi, jadi keragamannya dinilai dari kolom adegan dan pemeriksaan manual, bukan dari jumlahnya.

## Contoh gambar tanpa tangan terdeteksi

- A, xdn2gj38xf-v1: 1 gagal, misalnya `A_74.jpg`
- A, yhsgmynccf-v1: 1 gagal, misalnya `A_74_jpg.rf.29e08c5a9a5805db6c9610724b1d6fc4.jpg`
- C, xdn2gj38xf-v1: 1 gagal, misalnya `C_114.jpg`
- C, yhsgmynccf-v1: 1 gagal, misalnya `C_114_jpg.rf.92edb198d63f7d21c8f72ac494bd875b.jpg`
- D, xdn2gj38xf-v1: 1 gagal, misalnya `D_2.jpg`
- D, yhsgmynccf-v1: 2 gagal, misalnya `D_2_jpg.rf.dae18e0b8bd6d158cf89d43726de82fe.jpg`, `D_0_jpg.rf.7bd3f1a04b13ddf57b6f8f33c9d82269.jpg`
- O, xdn2gj38xf-v1: 1 gagal, misalnya `O_98.jpg`
- O, yhsgmynccf-v1: 2 gagal, misalnya `O_98_jpg.rf.6953e6f4cebc08887110befc77773eed.jpg`, `O_117_jpg.rf.2cdb4604d190a4efdfec59a9697acc6c.jpg`
- P, xdn2gj38xf-v1: 8 gagal, misalnya `P_87.jpg`, `P_85.jpg`, `P_101.jpg`
- P, yhsgmynccf-v1: 8 gagal, misalnya `P_74_jpg.rf.8d1671028f4d86a0312aabc9ccf47089.jpg`, `P_11_jpg.rf.86227842d96eecebc2df9b40d4e0fc90.jpg`, `P_91_jpg.rf.0b75e687bf146d4d673dbf9190779164.jpg`
