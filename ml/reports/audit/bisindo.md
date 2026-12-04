# Audit dataset BISINDO

Dibuat oleh `python -m isyarat_ml.audit --system bisindo` pada 2026-12-04. Angka di sini hasil hitungan skrip, bukan isian tangan. Keputusan audit ada di `ml/reports/data_audit.md`.

- Huruf dalam cakupan versi 1: A B C D E F G H I K L M N O P Q S T U V W X Y Z
- Sumber: foto atau frame unik menurut nama berkas. Salinan augmentasi, salinan Roboflow, dan tempelan latar dihitung sebagai sumbernya
- Terulang: sumber yang dHash-nya berjarak paling banyak 6 dari 64 bit dari sumber di dataset sebelumnya dalam tabel ini
- Adegan: sumber yang dirangkai berantai dengan jarak dHash yang sama di dalam satu dataset. Kalau tangan kecil di gambar, hash ini didominasi latar, jadi adegan berarti sesi atau tempat, bukan foto
- Sampel MediaPipe: 50 gambar per huruf per dataset dari wakil tiap sumber, seed 42, model `hand_landmarker.task` SHA-256 `fbc2a30080c3…`, num_hands 2. Label tangan adalah keluaran mentah MediaPipe

## Berkas

| Dataset | Berkas | Bukan gambar | Tak dikenali | Rusak | EXIF diputar | Duplikat persis | Ukuran terbanyak |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [4xnkvr88tk-v1](https://data.mendeley.com/datasets/4xnkvr88tk/1) | 8040 | 0 | 0 | 0 | 0 | 0 | 640x480 (8040) |
| [235c78xbmk-v2](https://data.mendeley.com/datasets/235c78xbmk/2) | 39514 | 19761 | 0 | 0 | 0 | 1 | 640x640 (18281), 640x589 (1414), 640x608 (38) |

Sidik isi (SHA-256 manifest semua berkas, U19):

- 4xnkvr88tk-v1: `d75c6714c83bebd3b1ac6d05d650daaa6c129ce227be1bc2779af65c600973d0`, cocok dengan catatan
- 235c78xbmk-v2: `aaad21cf8518431546eb502cb7b37b3eb924f607337aca52089a0d3c441f4533`, cocok dengan catatan

## Kelompok dari nama berkas

- 4xnkvr88tk-v1: 8040 gambar, 8040 bukan augmentasi atau salinan. Kelompok: (tanpa tanda) 1400, 2 780, 3 780, AR 5080
- 235c78xbmk-v2: 19753 gambar, 11821 bukan augmentasi atau salinan. Kelompok: (tanpa tanda) 19753

## Per huruf

Tiap sel dataset berisi berkas / sumber / terulang / adegan.

| Huruf | Cakupan | 4xnkvr88tk-v1 | 235c78xbmk-v2 | Gambar asli | Deteksi 4xnkvr88tk-v1 | Deteksi 235c78xbmk-v2 | Deteksi gabungan | Tangan 0/1/2 | Label tangan |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | ya | 340 / 340 / 0 / 9 | 1081 / 992 / 0 / 255 | 1332 | 46/50 | 46/50 | 92% | 8/15/77 | Left+Right 72, Right 9, Left 6, Left+Left 3, Right+Right 2 |
| B | ya | 340 / 340 / 0 / 6 | 1284 / 1208 / 0 / 254 | 1548 | 45/50 | 48/50 | 93% | 7/37/56 | Left+Right 55, Right 21, Left 16, Right+Right 1 |
| C | ya | 340 / 340 / 0 / 6 | 1067 / 1043 / 0 / 248 | 1383 | 36/50 | 47/50 | 83% | 17/65/18 | Right 42, Left 23, Left+Right 17, Right+Right 1 |
| D | ya | 340 / 340 / 0 / 6 | 985 / 963 / 0 / 240 | 1303 | 34/50 | 46/50 | 80% | 20/24/56 | Left+Right 53, Left 15, Right 9, Left+Left 2, Right+Right 1 |
| E | ya | 340 / 340 / 0 / 6 | 1106 / 1094 / 0 / 217 | 1434 | 31/50 | 48/50 | 79% | 21/68/11 | Right 46, Left 22, Left+Right 9, Right+Right 1, Left+Left 1 |
| F | ya | 340 / 340 / 0 / 6 | 1115 / 1100 / 0 / 243 | 1440 | 26/50 | 46/50 | 72% | 28/28/44 | Left+Right 36, Right 18, Left 10, Left+Left 6, Right+Right 2 |
| G | ya | 300 / 300 / 0 / 5 | 897 / 885 / 0 / 204 | 1185 | 33/50 | 43/50 | 76% | 24/36/40 | Left+Right 36, Right 19, Left 17, Right+Right 2, Left+Left 2 |
| H | ya | 300 / 300 / 0 / 5 | 1066 / 1059 / 0 / 242 | 1359 | 38/50 | 47/50 | 85% | 15/22/63 | Left+Right 60, Left 12, Right 10, Right+Right 2, Left+Left 1 |
| I | ya | 300 / 300 / 0 / 6 | 936 / 932 / 0 / 188 | 1232 | 28/50 | 48/50 | 76% | 24/59/17 | Right 44, Left 15, Left+Right 12, Right+Right 5 |
| J | tidak | 300 / 300 / 0 / 6 | 967 / 963 / 0 / 177 | 1263 | 26/50 | 46/50 | 72% | 28/57/15 | Right 30, Left 27, Left+Right 11, Right+Right 4 |
| K | ya | 300 / 300 / 0 / 6 | 956 / 953 / 0 / 248 | 1253 | 45/50 | 48/50 | 93% | 7/20/73 | Left+Right 68, Left 10, Right 10, Left+Left 4, Right+Right 1 |
| L | ya | 300 / 300 / 0 / 6 | 757 / 756 / 0 / 146 | 1056 | 29/50 | 43/50 | 72% | 28/56/16 | Right 41, Left 15, Left+Right 14, Right+Right 2 |
| M | ya | 300 / 300 / 0 / 9 | 533 / 533 / 0 / 145 | 833 | 50/50 | 43/50 | 93% | 7/50/43 | Left+Right 38, Right 32, Left 18, Right+Right 3, Left+Left 2 |
| N | ya | 300 / 300 / 0 / 6 | 432 / 431 / 0 / 111 | 731 | 49/50 | 47/50 | 96% | 4/57/39 | Right 37, Left+Right 34, Left 20, Right+Right 5 |
| O | ya | 300 / 300 / 0 / 10 | 572 / 572 / 0 / 117 | 872 | 30/50 | 47/50 | 77% | 23/59/18 | Right 32, Left 27, Left+Right 16, Right+Right 1, Left+Left 1 |
| P | ya | 300 / 300 / 0 / 6 | 973 / 973 / 0 / 177 | 1273 | 44/50 | 45/50 | 89% | 11/25/64 | Left+Right 62, Left 16, Right 9, Left+Left 1, Right+Right 1 |
| Q | ya | 300 / 300 / 0 / 7 | 543 / 542 / 0 / 122 | 842 | 38/50 | 47/50 | 85% | 15/27/58 | Left+Right 56, Left 18, Right 9, Right+Right 2 |
| R | tidak | 300 / 300 / 0 / 6 | 148 / 147 / 0 / 34 | 447 | 29/50 | 47/50 | 76% | 24/59/17 | Right 31, Left 28, Left+Right 16, Right+Right 1 |
| S | ya | 300 / 300 / 0 / 6 | 529 / 526 / 0 / 145 | 826 | 48/50 | 44/50 | 92% | 8/24/68 | Left+Right 67, Left 18, Right 6, Right+Right 1 |
| T | ya | 300 / 300 / 0 / 7 | 876 / 875 / 0 / 181 | 1175 | 42/50 | 50/50 | 92% | 8/21/71 | Left+Right 66, Left 17, Left+Left 5, Right 4 |
| U | ya | 300 / 300 / 0 / 6 | 566 / 562 / 0 / 96 | 862 | 27/50 | 44/50 | 71% | 29/62/9 | Right 34, Left 28, Left+Right 8, Right+Right 1 |
| V | ya | 300 / 300 / 0 / 6 | 547 / 547 / 0 / 112 | 847 | 21/50 | 39/50 | 60% | 40/50/10 | Right 31, Left 19, Left+Right 7, Left+Left 2, Right+Right 1 |
| W | ya | 300 / 300 / 0 / 14 | 532 / 531 / 0 / 102 | 831 | 34/50 | 48/50 | 82% | 18/13/69 | Left+Right 63, Left 8, Left+Left 5, Right 5, Right+Right 1 |
| X | ya | 300 / 300 / 0 / 8 | 493 / 492 / 0 / 111 | 792 | 39/50 | 48/50 | 87% | 13/23/64 | Left+Right 62, Right 12, Left 11, Right+Right 1, Left+Left 1 |
| Y | ya | 300 / 300 / 0 / 6 | 476 / 476 / 0 / 108 | 776 | 26/50 | 48/50 | 74% | 26/40/34 | Left+Right 34, Left 21, Right 19 |
| Z | ya | 300 / 300 / 0 / 7 | 316 / 316 / 0 / 101 | 616 | 33/50 | 45/50 | 78% | 22/61/17 | Right 38, Left 23, Left+Right 12, Left+Left 3, Right+Right 2 |

## Syarat gerbang yang bisa dihitung

| Syarat | Ambang | Hasil | Status |
| --- | --- | --- | --- |
| Huruf statis tersedia | 24 dari 24 | 24 dari 24 | lolos |
| Gambar asli per huruf | minimal 150 | terkecil 616 | lolos |
| Deteksi MediaPipe per huruf, gabungan | minimal 80% | terendah 60%; kurang: E (79%), F (72%), G (76%), I (76%), L (72%), O (77%), U (71%), V (60%), Y (74%), Z (78%) | gagal |
| Deteksi MediaPipe per dataset | sebagai rincian | 4xnkvr88tk-v1 terendah 42% (V), 16 huruf di bawah ambang; 235c78xbmk-v2 terendah 78% (V), 1 huruf di bawah ambang | - |
| Keragaman peraga | 5 peraga atau 2 dataset independen | perlu dicek manual | - |
| Cocok dengan video pelajaran | 22 dari 24 | perlu dicek manual | - |

Gambar asli dari frame video atau foto beruntun saling berkorelasi, jadi keragamannya dinilai dari kolom adegan dan pemeriksaan manual, bukan dari jumlahnya.

## Contoh gambar tanpa tangan terdeteksi

- A, 4xnkvr88tk-v1: 4 gagal, misalnya `A_0176.jpg`, `A_0161.jpg`, `A_0193.jpg`
- A, 235c78xbmk-v2: 4 gagal, misalnya `frame_0852_jpg.rf.2ab5da389998851dd0225d6b41e4041c.jpg`, `frame_0378_jpg.rf.bd980cb0e690c05dd2b5935d4b647ab0.jpg`, `frame_0162_jpg.rf.a92af4a0f769cfd086f93d915acc80c9.jpg`
- B, 4xnkvr88tk-v1: 5 gagal, misalnya `B_0009_AR.jpg`, `B_0083_AR.jpg`, `B_0090_AR.jpg`
- B, 235c78xbmk-v2: 2 gagal, misalnya `frame_6290.jpg`, `frame_0001_jpg.rf.4efccbc687d4d086e5ad6122254b863f.jpg`
- C, 4xnkvr88tk-v1: 14 gagal, misalnya `C_0149_AR.jpg`, `C_0022_AR.jpg`, `C_0012.jpg`
- C, 235c78xbmk-v2: 3 gagal, misalnya `frame_3077_jpg.rf.f843d11e8e9352804b5d00fd1cc0cf41.jpg`, `frame_1129_jpg.rf.05309d6db6f8abb2311ed5ebe7664a2e.jpg`, `frame_2149_jpg.rf.ca31c59001015f06cc77804ae8d74de6.jpg`
- D, 4xnkvr88tk-v1: 16 gagal, misalnya `D_0014_AR.jpg`, `D_0134_AR.jpg`, `D_0064_AR.jpg`
- D, 235c78xbmk-v2: 4 gagal, misalnya `frame_12576_2.jpg`, `frame_1454_jpg.rf.b581d2dde8f9d423d801fb9ce736de85.jpg`, `frame_14070.jpg`
- E, 4xnkvr88tk-v1: 19 gagal, misalnya `E_0159_AR.jpg`, `E_0169_AR.jpg`, `E_0188_AR.jpg`
- E, 235c78xbmk-v2: 2 gagal, misalnya `frame_13545.jpg`, `frame_0498-2-_jpg.rf.658b5ac332af7398888a44df0c663b1d.jpg`
- F, 4xnkvr88tk-v1: 24 gagal, misalnya `F_0011_AR.jpg`, `F_0072.jpg`, `F_0051_AR.jpg`
- F, 235c78xbmk-v2: 4 gagal, misalnya `frame_2263_jpg.rf.913efd48b67c6ce21b233a1a024a9f5c.jpg`, `frame_3188_jpg.rf.e08e271cbdc066248b6b596cc5b44a4a.jpg`, `frame_4040_jpg.rf.f065d045c48e4b53f89e10a6b4f5cd41.jpg`
- G, 4xnkvr88tk-v1: 17 gagal, misalnya `G_0140_AR.jpg`, `G_0139_AR.jpg`, `G_0040_AR.jpg`
- G, 235c78xbmk-v2: 7 gagal, misalnya `frame_18249.jpg`, `frame_0326_jpg.rf.4bfdf2e0aee773fd53e8f43d2aa0fb13.jpg`, `frame_18453.jpg`
- H, 4xnkvr88tk-v1: 12 gagal, misalnya `H_0015_AR.jpg`, `H_0077_AR.jpg`, `H_0066_AR.jpg`
- H, 235c78xbmk-v2: 3 gagal, misalnya `frame_0490_jpg.rf.4a72a5fb345c9a83e796e1d874212759.jpg`, `frame_3223_jpg.rf.3dd34be91830bb6842652c3d46b27ef4.jpg`, `frame_3691_jpg.rf.87bbbde88a59b2af65a7a942384852a4.jpg`
- I, 4xnkvr88tk-v1: 22 gagal, misalnya `I_0014_AR.jpg`, `I_0181_AR.jpg`, `I_0157_AR.jpg`
- I, 235c78xbmk-v2: 2 gagal, misalnya `frame_43554.jpg`, `frame_5438_jpg.rf.dfe5a0ad2083e63e81c43709656b40ad.jpg`
- K, 4xnkvr88tk-v1: 5 gagal, misalnya `K_0100_AR.jpg`, `K_0108_AR.jpg`, `K_0054_AR.jpg`
- K, 235c78xbmk-v2: 2 gagal, misalnya `frame_11625_jpg.rf.1a6c6dbaa82d8e06191970ffb037e382.jpg`, `frame_1137_jpg.rf.b3160e3fb8e14637524894bc2827311b.jpg`
- L, 4xnkvr88tk-v1: 21 gagal, misalnya `L_0060_AR.jpg`, `L_0186_AR.jpg`, `L_0193_AR.jpg`
- L, 235c78xbmk-v2: 7 gagal, misalnya `frame_30827.jpg`, `frame_5669_jpg.rf.b7fd3de002df47842e87a69c6eef3e1a.jpg`, `frame_15814_jpg.rf.dcf7c19b68fad7b2f18e1576218db019.jpg`
- M, 235c78xbmk-v2: 7 gagal, misalnya `frame_18056_jpg.rf.10d9b4a4351d8c1cd527bd5072e70db0.jpg`, `frame_18036_jpg.rf.849576c1de621b931a47d3d7fbe8d4db.jpg`, `frame_17174_jpg.rf.10f02c700d5e551bb57363b903281937.jpg`
- N, 4xnkvr88tk-v1: 1 gagal, misalnya `N_0108_AR.jpg`
- N, 235c78xbmk-v2: 3 gagal, misalnya `frame_20013_jpg.rf.013c1e7711e15dfaba573ea49e48164e.jpg`, `frame_19065_jpg.rf.36c42102df1188f682f6682b57715cef.jpg`, `frame_20069_jpg.rf.64553117e43f81501ff15b9a15112b47.jpg`
- O, 4xnkvr88tk-v1: 20 gagal, misalnya `O_0173_AR.jpg`, `O_0183_AR.jpg`, `O_0017_AR.jpg`
- O, 235c78xbmk-v2: 3 gagal, misalnya `frame_3371_jpg.rf.167fcb574e0d14d56338b62e3a1168c8.jpg`, `frame_4899-2-_jpg.rf.75bb065360534af78b726217b7d3764b.jpg`, `frame_69473.jpg`
- P, 4xnkvr88tk-v1: 6 gagal, misalnya `P_0024_AR.jpg`, `P_0015_AR.jpg`, `P_0036_AR.jpg`
- P, 235c78xbmk-v2: 5 gagal, misalnya `frame_22417_jpg.rf.b99c7b18885f5b03c16758440cc405b6.jpg`, `frame_8402_jpg.rf.4a383380b26fb556d2df7c8f0b7aaf7d.jpg`, `frame_23130_jpg.rf.735f1960fe6785911532623154ee1968.jpg`
- Q, 4xnkvr88tk-v1: 12 gagal, misalnya `Q_0081_AR.jpg`, `Q_0084_AR.jpg`, `Q_0178_AR.jpg`
- Q, 235c78xbmk-v2: 3 gagal, misalnya `frame_25541_jpg.rf.5aa62aa342de52d9c25491a9cdf132bc.jpg`, `frame_25831_jpg.rf.ad942e0cc601ac4fbbab9491e01e12fc.jpg`, `frame_27034_jpg.rf.1a48d11ff6c25a690f86338ded63e8db.jpg`
- S, 4xnkvr88tk-v1: 2 gagal, misalnya `S_0137_AR.jpg`, `S_0150_AR.jpg`
- S, 235c78xbmk-v2: 6 gagal, misalnya `frame_31290_jpg.rf.e974f5db532bc444759dc53fdafc47f7.jpg`, `frame_1787_jpg.rf.00f358d83cdbf062e24d6268449e7974.jpg`, `frame_30260_jpg.rf.03e486cc7a8a5c9117578470b81ae2a7.jpg`
- T, 4xnkvr88tk-v1: 8 gagal, misalnya `T_0184_AR.jpg`, `T_0063_AR.jpg`, `T_0029_AR.jpg`
- U, 4xnkvr88tk-v1: 23 gagal, misalnya `U_0130_AR.jpg`, `U_0030_AR.jpg`, `U_0122_AR.jpg`
- U, 235c78xbmk-v2: 6 gagal, misalnya `frame_45225.jpg`, `frame_36011_jpg.rf.11d3cfbe35de99cf326401159023b09e.jpg`, `frame_28789_jpg.rf.7279ff58990e942f3d363e1ca4e27162.jpg`
- V, 4xnkvr88tk-v1: 29 gagal, misalnya `V_0004_AR.jpg`, `V_0059_AR.jpg`, `V_0062_AR.jpg`
- V, 235c78xbmk-v2: 11 gagal, misalnya `frame_36909_jpg.rf.a3d8fb2056d5c1aae2356866e98c698e.jpg`, `frame_29518_jpg.rf.1e9c58efa43d16f9dc7b606ef23fc8c5.jpg`, `frame_38025_jpg.rf.372d74e0a0b652eb3802fdb0c75878ab.jpg`
- W, 4xnkvr88tk-v1: 16 gagal, misalnya `W_0133_AR.jpg`, `W_0073_AR.jpg`, `W_0128_AR.jpg`
- W, 235c78xbmk-v2: 2 gagal, misalnya `frame_39698_jpg.rf.e420b37d03b5b8e11614b29db51c235f.jpg`, `frame_37191.jpg`
- X, 4xnkvr88tk-v1: 11 gagal, misalnya `X_0054_AR.jpg`, `X_0101_AR.jpg`, `X_0040_AR.jpg`
- X, 235c78xbmk-v2: 2 gagal, misalnya `frame_8335_jpg.rf.64235650d65ec6a7c63b03f5c50cc412.jpg`, `frame_38114.jpg`
- Y, 4xnkvr88tk-v1: 24 gagal, misalnya `Y_0181_AR.jpg`, `Y_0166_AR.jpg`, `Y_0101_AR.jpg`
- Y, 235c78xbmk-v2: 2 gagal, misalnya `frame_42378_jpg.rf.e735b64db300f704896af7b691289d25.jpg`, `frame_10407_jpg.rf.91f81d1bd296253a6436bc718b78b26f.jpg`
- Z, 4xnkvr88tk-v1: 17 gagal, misalnya `Z_0166_AR.jpg`, `Z_0093_AR.jpg`, `Z_0123_AR.jpg`
- Z, 235c78xbmk-v2: 5 gagal, misalnya `frame_68106.jpg`, `frame_12320_jpg.rf.543f0399bef1ef6b19e0c2aa340bf53b.jpg`, `frame_51724.jpg`
