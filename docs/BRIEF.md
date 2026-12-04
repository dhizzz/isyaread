# Brief Claude Code: Web Belajar Bahasa Isyarat

Dec 3, 2026 · @dis

## 1. Cara pakai brief ini

Brief ini acuan utama untuk Claude Code: kerjakan satu fase, buktikan gerbangnya lolos, baru lanjut. Kalau isi brief bertentangan dengan kenyataan teknis, misalnya API library atau isi dataset, Claude Code berhenti dan melapor.

### Langkah memulai

1. Ekspor dokumen ini ke Markdown, lalu simpan sebagai `docs/BRIEF.md` di folder repo yang masih kosong.
2. Buat `CLAUDE.md` di akar repo dari isi bagian 24.
3. Tempel prompt pembuka dari bagian 24. Claude Code membaca brief, bertanya, dan menyusun rencana sebelum menulis kode.
4. Kerjakan tiket di bagian 21 satu per satu. Satu tiket = satu commit atau satu branch kecil.
5. Di akhir tiap fase, jalankan uji gerbang, catat hasilnya di `docs/GATES.md`, baru minta lanjut.

### Aturan wajib untuk Claude Code

1. Tanya dulu kalau ada yang ambigu, sebelum membuat file kode.
2. Cek dokumentasi resmi versi terpasang sebelum memakai API MediaPipe, ONNX Runtime, Next.js, atau Supabase.
3. Jangan mengarang bentuk isyarat, arti isyarat, sumber, atau lisensi. Data yang belum ada ditandai `belum ditinjau`.
4. Frame video kamera tidak boleh dikirim, disimpan, atau dicatat di server mana pun.
5. Tidak ada placeholder palsu: fitur yang belum dibuat ditandai jelas di UI atau tidak ditampilkan.
6. Dependensi baru harus disertai alasan satu kalimat dan alternatif yang dipertimbangkan.
7. Semua teks antarmuka berbahasa Indonesia. Nama variabel, fungsi, dan commit berbahasa Inggris.
8. Fase berikutnya tidak dimulai kalau gerbang fase sebelumnya gagal.

### Tanda status di brief ini

| Tanda | Arti | Boleh diubah Claude Code? |
| --- | --- | --- |
| Keputusan | Sudah dipilih Yudhis | Tidak, kecuali Yudhis menyetujui |
| Usulan | Default dari brief | Ya, dengan alasan tertulis di `docs/DECISIONS.md` |
| Verifikasi | Belum pasti, harus dicek saat membangun | Wajib dicek dan dicatat hasilnya |

Angka seperti ambang keyakinan, target akurasi, dan batas performa berstatus usulan, kecuali disebut lain.

### Bagian yang dibaca per fase

| Fase | Isi fase | Bagian utama |
| --- | --- | --- |
| 0 | Konten dan audit data | 4, 11, 15 |
| 1 | Fondasi web dan materi BISINDO | 7, 8, 9, 10, 11, 17, 18, 20 |
| 2 | Kuis dan progress | 12, 17, 19 |
| 3 | Kamus dan materi SIBI | 9, 11, 12 |
| 4 | Latihan webcam dan model | 6, 13, 14, 15, 16, 18, 19 |
| 5 | Pelengkap, aksesibilitas, portofolio | 10, 20, 22, 23 |

## 2. Ringkasan proyek

Bangun web belajar BISINDO dan SIBI berisi materi video, kuis, kamus, progress, dan latihan huruf lewat webcam yang diproses di browser. Proyek ini untuk belajar sekaligus portofolio, jadi kualitas teknis dan kejujuran hasil sama pentingnya dengan fitur.

### Tujuan

| Tujuan | Terbukti kalau |
| --- | --- |
| Pemula bisa belajar abjad dan kosakata dasar | Menyelesaikan pelajaran B1 sesi 1 dengan skor minimal 8 dari 10 |
| Pengguna bisa berlatih ejaan jari dan dapat umpan balik | Huruf diam dikenali di laptop dengan kamera biasa |
| Pengguna ingat apa yang dipelajari | Isyarat yang salah muncul lagi di antrean ulang sesuai jadwal |
| Portofolio menunjukkan kemampuan nyata | Demo publik, studi kasus, dan metrik model yang bisa diulang |
| Pemilik proyek paham seluruh alurnya | Bisa menjelaskan data, fitur, model, dan batasannya tanpa membuka kode |

### Pengguna sasaran

| Pengguna | Situasi | Kebutuhan utama |
| --- | --- | --- |
| Pemula dengar | Ingin menyapa teman, rekan kerja, atau pelanggan Tuli | BISINDO dasar, video jelas, bisa diulang pelan |
| Pelajar atau mahasiswa | Perlu referensi abjad dan kosakata | Kamus cepat, label sistem yang tegas |
| Orang di lingkungan SLB | Berhadapan dengan SIBI di kelas | Jalur SIBI, termasuk imbuhan |
| Penilai portofolio | Punya waktu 3 menit | Mode tamu, demo webcam, halaman studi kasus |

### Yang tidak dikerjakan di versi 1

- Penerjemah kalimat bahasa isyarat, baik dari video ke teks maupun sebaliknya.
- Pengenalan huruf bergerak, kata, kalimat, atau ekspresi wajah lewat webcam.
- Latihan webcam di ponsel atau tablet.
- Aplikasi native.
- Pembayaran, iklan, atau fitur sosial.
- Unggah, rekam, atau simpan video pengguna.
- Panel admin lengkap. Konten diubah lewat file di repo.

### Ukuran sukses

| Ukuran | Target (usulan) |
| --- | --- |
| Jalan ke pelajaran pertama dari beranda | Maksimal 3 klik |
| Kecepatan deteksi di Mac mini M2 atau laptop setara | Minimal 15 frame per detik |
| Umpan balik setelah pose bertahan cukup lama | Di bawah 300 ms |
| Akurasi model pada data dari orang atau sumber yang tidak ikut latih | Macro-F1 minimal 0,90 |
| Akurasi pada rekaman webcam uji sendiri | Macro-F1 minimal 0,80 |
| Halaman tanpa webcam | Bisa dipakai penuh tanpa kamera dan tanpa suara |
| Skor aksesibilitas Lighthouse | Minimal 95 |
| Konten | 100% isyarat punya sumber dan status tinjauan |

## 3. Keputusan, asumsi, dan hal yang masih terbuka

Tujuh hal sudah diputuskan, sisanya default yang boleh diubah dengan alasan tertulis. Pertanyaan terbuka punya jawaban cadangan supaya pekerjaan tidak macet.

### Keputusan

| Kode | Keputusan |
| --- | --- |
| D1 | Dua sistem diajarkan: BISINDO dan SIBI, sebagai jalur terpisah |
| D2 | Tujuan proyek: belajar dan portofolio |
| D3 | Fitur: materi dan kuis, kamus isyarat, latihan webcam, progress belajar |
| D4 | Video peragaan ditanam dari YouTube |
| D5 | Latihan webcam ditargetkan untuk laptop dan komputer |
| D6 | Data latih model memakai dataset publik terlebih dahulu |
| D7 | Kode dibangun di Claude Code |

### Usulan default

| Kode | Usulan | Alasan |
| --- | --- | --- |
| U1 | Next.js 16 (App Router), TypeScript, Tailwind CSS | Satu proyek untuk halaman dan operasi server |
| U2 | Supabase untuk akun dan data pengguna, Vercel untuk hosting | Cukup dengan paket gratis untuk proyek pribadi |
| U3 | MediaPipe Hand Landmarker ditambah model klasifikasi kecil berformat ONNX, keduanya di browser | Video tidak perlu keluar dari perangkat |
| U4 | Webcam versi 1 hanya huruf diam | Huruf bergerak butuh model urutan frame |
| U5 | Webcam mulai dari SIBI, lalu BISINDO | Abjad SIBI satu tangan, risiko tangan saling menutupi lebih kecil. Bisa dibalik oleh hasil audit data |
| U6 | Materi BISINDO dibangun lebih dulu | BISINDO adalah bahasa komunitas Tuli |
| U7 | Tebakan diterima kalau keyakinan minimal 0,8 dan bertahan 1 detik | Mengurangi tebakan yang berkedip |
| U8 | Lulus kuis minimal 8 dari 10. Isyarat salah diulang setelah 1, 3, dan 7 hari | Sederhana dan mudah diuji |
| U9 | Ada mode tamu: progress disimpan di perangkat, login opsional | Penilai portofolio bisa mencoba tanpa akun |
| U10 | Login memakai Google. Tautan lewat email hanya setelah ada layanan email sendiri | Email bawaan Supabase [hanya terkirim ke anggota tim proyek](https://supabase.com/docs/guides/auth/auth-smtp) |
| U11 | Konten materi disimpan sebagai file di repo. Database hanya menyimpan data pengguna | Konten ikut versi git, dan materi tetap tampil saat database bermasalah |
| U12 | Tema terang dan gelap | Latihan sering dilakukan malam hari |

U9 mengubah langkah pertama flowchart dari wajib login menjadi tamu atau login. U11 menggantikan tabel `signs` dan `lessons` di dokumen roadmap sebelumnya.

### Pertanyaan terbuka

| Kode | Pertanyaan | Dibutuhkan sebelum | Default kalau belum dijawab |
| --- | --- | --- | --- |
| Q1 | Apa nama aplikasi dan domainnya? | Fase 1 | Nama kerja `web-isyarat`, domain bawaan Vercel |
| Q2 | Mode tamu disetujui? | Fase 1 | Ya |
| Q3 | Sistem mana yang pertama di webcam? | Akhir Fase 0 | SIBI, kecuali audit data berkata lain |
| Q4 | Adakah pengajar atau anggota komunitas Tuli yang bisa meninjau materi? | Publikasi Fase 1 | Semua konten diberi label belum ditinjau |
| Q5 | Siapa 2 sampai 3 orang yang bersedia membantu merekam data uji? | Fase 4 | Hanya pemilik proyek, hasil dilaporkan sebagai terbatas |
| Q6 | Apakah web akan menghasilkan uang? | Fase 5 | Tidak. Paket Hobby Vercel [hanya untuk pemakaian non-komersial](https://vercel.com/docs/limits/fair-use-guidelines) |

## 4. Konteks BISINDO, SIBI, dan etika

BISINDO dan SIBI harus diperlakukan sebagai dua hal berbeda di data, antarmuka, dan model. Satu isyarat selalu membawa label sistemnya.

| Aspek | BISINDO | SIBI |
| --- | --- | --- |
| Asal | Tumbuh [alami di komunitas Tuli](https://jurnal.unimed.ac.id/2012/index.php/gorga/article/viewFile/48894/23375) | Dibakukan 1994 lewat [Kepmendikbud 0161/U/1994](https://jurnal.unimed.ac.id/2012/index.php/gorga/article/viewFile/48894/23375) |
| Tata bahasa | Punya pola sendiri | Mengikuti bahasa Indonesia, [termasuk isyarat imbuhan](https://p2k.stekom.ac.id/ensiklopedia/Bahasa_Isyarat_Indonesia) |
| Abjad jari | [Satu atau dua tangan](https://data.mendeley.com/datasets/4gtxgjy6xv) | Satu tangan, [mirip ASL](https://jutif.if.unsoed.ac.id/index.php/jurnal/article/download/5337/1192/20350) |
| Huruf bergerak | [J dan R butuh gerakan](https://ojs.uajy.ac.id/index.php/jbi/article/view/12013/4269) | J dan Z, [lazim dikeluarkan dari riset huruf diam](https://ojs.udb.ac.id/Senatib/article/download/5327/3457) |
| Variasi | [Berbeda antar daerah](https://jurnal.unimed.ac.id/2012/index.php/gorga/article/viewFile/48894/23375) | Dibakukan secara nasional |
| Konteks pakai | Keseharian komunitas Tuli | Pengajaran di [SLB](https://openlibrary.telkomuniversity.ac.id/home/information/id/339.html) |

SIBI [tidak sepenuhnya diterima komunitas Tuli](https://jurnal.unimed.ac.id/2012/index.php/gorga/article/viewFile/48894/23375). Pada 30 Juni 2026, Kemendikdasmen meluncurkan [program pendidikan bilingual yang memakai BISINDO](https://pkplk.kemendikdasmen.go.id/pendidikan-bilingual-membuka-kesempatan-belajar-yang-setara-bagi-murid-tuli/).

### Aturan isi yang wajib dipatuhi aplikasi

1. Tiap isyarat menampilkan label sistem, sumber, dan status tinjauan.
2. Isyarat BISINDO menampilkan daerah asal peragaan kalau diketahui. Kalau tidak, tertulis `daerah tidak diketahui`.
3. Perbandingan BISINDO dan SIBI disajikan netral, tanpa menyebut salah satunya salah.
4. Aplikasi tidak pernah mengklaim bisa menerjemahkan bahasa isyarat.
5. Deskripsi tertulis tentang bentuk gerakan hanya ditambahkan kalau sudah diperiksa peninjau. Video adalah acuan utama.
6. Pembuat video diberi kredit dengan nama kanal dan tautan. Video tidak diunduh atau diunggah ulang.
7. Kata `Tuli` ditulis dengan huruf besar saat merujuk identitas komunitas.

### Lima unsur isyarat dan batas penilaian webcam

| Unsur | Contoh yang dicek saat meniru | Dinilai webcam versi 1? |
| --- | --- | --- |
| Bentuk tangan | Jari terbuka, tertekuk, atau menyentuh | Ya, untuk huruf diam |
| Arah telapak | Menghadap depan, diri sendiri, atas, bawah | Sebagian, lewat posisi titik tangan |
| Posisi terhadap tubuh | Depan dada, dekat dahi atau dagu | Tidak |
| Gerakan | Arah, pengulangan, kecepatan | Tidak |
| Ekspresi dan tubuh | Alis, mulut, kepala, bahu | Tidak |

Teks wajib di halaman latihan: `Latihan ini hanya memeriksa bentuk tangan untuk huruf diam. Ia tidak menilai gerakan, ekspresi, atau kelancaran, dan bisa salah.`

### Keterlibatan komunitas

Risiko terbesar proyek ini adalah mengajarkan isyarat yang keliru. [Pusbisindo](https://www.pusbisindo.org/) bisa dihubungi untuk kelas dan calon peninjau. Waktu peninjau sebaiknya dibayar atau minimal diberi kredit, sesuai kesepakatan dengan mereka.

## 5. Fitur, user story, dan kriteria terima

Ada 24 user story dalam tujuh kelompok. Prioritas `Wajib` harus ada sebelum fase ditutup, `Sebaiknya` dikerjakan kalau gerbang sudah aman, `Nanti` boleh ditunda.

### Materi

| ID | Pengguna bisa | Selesai kalau | Prioritas | Fase |
| --- | --- | --- | --- | --- |
| US-01 | Memilih BISINDO atau SIBI dan membaca bedanya | Pilihan tersimpan dan bisa diganti dari header | Wajib | 1 |
| US-02 | Melihat level dan pelajaran beserta statusnya | Status terbaca lewat ikon dan teks: terkunci, terbuka, sedang, lulus | Wajib | 1 |
| US-03 | Menonton satu isyarat saja, mengulang, dan memperlambat | Pemutar hanya memutar potongan isyarat, ada ulang otomatis dan kecepatan 0,5x, 0,75x, 1x | Wajib | 1 |
| US-04 | Menandai isyarat sebagai sudah dipahami | Tanda tetap ada setelah halaman dimuat ulang | Wajib | 1 |
| US-05 | Melihat sumber, daerah, dan status tinjauan | Ketiganya tampil di kartu isyarat | Wajib | 1 |

### Kuis dan ulangan

| ID | Pengguna bisa | Selesai kalau | Prioritas | Fase |
| --- | --- | --- | --- | --- |
| US-06 | Mengerjakan kuis 10 soal dengan 3 jenis soal | Tidak ada pilihan ganda yang kembar, jawaban dikunci setelah diperiksa | Wajib | 2 |
| US-07 | Melihat skor dan membahas jawaban salah | Tiap soal salah bisa diputar ulang videonya | Wajib | 2 |
| US-08 | Membuka pelajaran berikutnya setelah lulus | Skor 8 membuka, skor 7 tidak | Wajib | 2 |
| US-09 | Mengulang isyarat yang salah sesuai jadwal | Muncul pada hari ke-1, ke-3, dan ke-7 sesuai tabel di bagian 12 | Wajib | 2 |

### Progress

| ID | Pengguna bisa | Selesai kalau | Prioritas | Fase |
| --- | --- | --- | --- | --- |
| US-10 | Melihat ringkasan belajar | Tampil pelajaran lulus per sistem, ulangan hari ini, dan 5 isyarat terlemah | Wajib | 2 |
| US-11 | Belajar tanpa akun | Semua materi dan kuis jalan sebagai tamu | Wajib | 1 |
| US-12 | Login dan membawa progress tamu | Tidak ada progress hilang saat digabung | Wajib | 2 |
| US-13 | Melihat rentetan hari belajar | Dihitung dari tanggal lokal pengguna | Nanti | 5 |

### Kamus

| ID | Pengguna bisa | Selesai kalau | Prioritas | Fase |
| --- | --- | --- | --- | --- |
| US-14 | Mencari isyarat dari kata Indonesia | Hasil muncul saat mengetik, termasuk dari sinonim | Wajib | 3 |
| US-15 | Menyaring menurut sistem, kategori, jenis, dan daerah | Saringan tersimpan di alamat halaman sehingga bisa dibagikan | Wajib | 3 |
| US-16 | Membandingkan kata yang sama di BISINDO dan SIBI | Dua video berdampingan dengan label tegas | Sebaiknya | 3 |
| US-17 | Melaporkan isyarat yang keliru | Laporan tersimpan dan ada konfirmasi | Sebaiknya | 3 |

### Latihan webcam

| ID | Pengguna bisa | Selesai kalau | Prioritas | Fase |
| --- | --- | --- | --- | --- |
| US-18 | Paham apa yang terjadi pada video sebelum memberi izin | Penjelasan privasi tampil sebelum dialog izin browser | Wajib | 4 |
| US-19 | Melihat gambar kamera, titik tangan, dan keyakinan | Tampilan seperti cermin dan titik menempel pada tangan | Wajib | 4 |
| US-20 | Mendapat petunjuk perbaikan jari | Maksimal 2 petunjuk, muncul saat posisi stabil tapi salah atau waktu habis | Sebaiknya | 4 |
| US-21 | Melihat contoh, melewati soal, dan menjeda | Bisa lewat tombol dan keyboard | Wajib | 4 |
| US-22 | Memilih tangan dominan | Pengguna kidal dikenali setara dengan pengguna tangan kanan | Wajib | 4 |

### Akun, privasi, dan konten

| ID | Sebagai | Bisa | Selesai kalau | Prioritas | Fase |
| --- | --- | --- | --- | --- | --- |
| US-23 | Pengguna | Mengunduh dan menghapus semua datanya | Setelah dihapus, tidak ada baris milik pengguna di database | Wajib | 2 |
| US-24 | Pemilik proyek | Menambah isyarat lewat file dan tahu kalau ada yang salah | Build gagal dengan pesan yang menunjuk file dan kolomnya | Wajib | 1 |

Fitur sumbang data titik tangan oleh pengguna bersifat opsional dan baru dibahas di Fase 5.

## 6. Alur aplikasi

Alur terbagi tiga: menyiapkan kamera, memproses tiap frame sampai nilai tersimpan, dan membuat model di Mac. Versi papan yang bisa digeser ada di [Flowchart Web Belajar Bahasa Isyarat](https://claude.ai/artifact/Hq5jAkkV66XCbg9KfKCUNW).

### 6.1 Sebelum kamera menyala

&#91;embedded content: alur sebelum kamera menyala\]

Setiap kegagalan punya jalan keluar. Pengguna tanpa kamera atau yang menolak izin tetap bisa belajar.

### 6.2 Tiap frame, penilaian, dan progress

&#91;embedded content: alur per frame, penilaian, dan progress\]

Tujuh langkah pertama berulang puluhan kali per detik. Baris dari `Catat benar` ke bawah hanya berjalan saat satu soal atau satu sesi selesai. Membuka pelajaran lewat sesi webcam mengikuti syarat di bagian 12.

### 6.3 Membuat model di Mac

&#91;embedded content: alur pembuatan model offline\]

Alur ini berjalan di Mac, terpisah dari web. Hasil akhirnya hanya dua file yang masuk ke repo: model ONNX dan `meta.json`.

### Perbedaan dengan papan flowchart

- Login menjadi opsional karena ada mode tamu (usulan U9).
- Penjelasan privasi tampil sebelum dialog izin kamera.
- Status sesi yang lebih rinci, termasuk jeda dan kamera terputus, ada di bagian 13.

## 7. Stack dan arsitektur

Pengenalan huruf berjalan seluruhnya di browser. Server hanya menyajikan halaman dan file model, serta menyimpan progress.

### Stack aplikasi web

| Lapisan | Pilihan | Alasan | Catatan yang sudah dicek |
| --- | --- | --- | --- |
| Framework | Next.js 16, App Router | Halaman statis untuk materi, server action untuk data | [Butuh Node.js 20.9 ke atas](https://nextjs.org/docs/app/guides/upgrading/version-16), TypeScript 5.1 ke atas, Safari 16.4 ke atas |
| Request boundary | `proxy.ts` | Menyegarkan sesi login | [Menggantikan `middleware.ts`](https://nextjs.org/blog/next-16) |
| Bahasa | TypeScript mode strict | Kontrak data jelas |  |
| Tampilan | Tailwind CSS, komponen dasar yang aksesibel (misalnya shadcn/ui) | Cepat dan konsisten | Tambah komponen hanya saat dipakai |
| Validasi | Zod | Satu skema untuk konten dan input server |  |
| Logika sesi | `useReducer` dengan reducer murni | Bisa diuji tanpa kamera | Tidak perlu library state di versi 1 |
| Akun dan data | Supabase (Postgres, Auth) lewat `@supabase/ssr` | Aturan akses per baris di database | [Pakai publishable key dan `getClaims()`](https://supabase.com/docs/guides/auth/server-side/nextjs) |
| Hosting | Vercel paket Hobby | Preview tiap perubahan | [100 GB transfer per bulan, non-komersial](https://vercel.com/docs/limits/fair-use-guidelines) |
| Video | YouTube IFrame Player API, domain `youtube-nocookie.com` | Bisa memutar potongan dan mengatur kecepatan | Referrer jangan diblokir, lihat bagian 18 |
| Deteksi tangan | `@mediapipe/tasks-vision`, Hand Landmarker | 21 titik per tangan di browser | [Panggilannya sinkron](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker/web_js) |
| Klasifikasi | `onnxruntime-web`, backend WASM | Model kecil, hasil sama dengan Python | [Banyak thread butuh cross-origin isolation](https://onnxruntime.ai/docs/tutorials/web/env-flags-and-session-options.html) |

### Stack pembuatan model

| Alat | Dipakai untuk |
| --- | --- |
| Python di virtual environment | Seluruh pipeline data. MediaPipe mendukung [Python 3.9 sampai 3.14 di macOS Apple Silicon](https://developers.google.com/edge/mediapipe/solutions/setup_python) |
| MediaPipe Tasks (Python) | Mengambil titik tangan dari gambar dataset |
| NumPy, pandas, Parquet | Menyimpan titik dan fitur tanpa memuat gambar berulang |
| scikit-learn | Model pembanding (kNN, Random Forest), metrik, confusion matrix |
| PyTorch | Melatih MLP |
| ONNX dan ONNX Runtime (Python) | Ekspor dan verifikasi model |
| pytest | Uji fitur, pembagian data, dan kesetaraan |

Semua versi dikunci saat Fase 1 dan Fase 4 dimulai, lalu dicatat di `docs/VERSIONS.md`. File WASM MediaPipe dan ONNX Runtime harus berasal dari versi paket yang terpasang.

### Peta komponen

&#91;embedded content: arsitektur web · browser, Vercel, Supabase, Mac\]

Kalau Supabase sedang tidak bisa dihubungi, materi, kuis tamu, dan latihan webcam tetap jalan karena semuanya ada di browser dan file statis.

### Prinsip arsitektur

1. Frame video tidak pernah keluar dari browser.
2. Logika yang menentukan benar atau salah ditulis sebagai fungsi murni.
3. Kamera dan rekaman titik tangan berada di balik satu antarmuka, sehingga sesi bisa diuji dengan data rekaman.
4. Sumber kebenaran konten adalah file di repo. Database hanya menyimpan data pengguna.
5. Library kamera dan model hanya dimuat di halaman latihan, lewat impor dinamis di sisi klien.
6. Spesifikasi fitur diberi versi. Browser menolak model yang versinya tidak cocok.

### Batas modul

| Modul | Tanggung jawab | Masukan | Keluaran |
| --- | --- | --- | --- |
| `CameraController` | Izin, stream, stop, pemetaan galat | Batasan kamera | Stream atau kode galat |
| `LandmarkSource` | Sumber hasil deteksi: kamera atau rekaman | Video atau file uji | Deretan `FrameResult` |
| `HandDetector` | Membungkus MediaPipe, di thread utama atau worker | Frame dan waktu | Daftar tangan |
| `FeatureExtractor` | Menghitung fitur versi `f1` | Tangan, ukuran frame, tangan dominan | 131 angka atau alasan ditolak |
| `LetterClassifier` | Menjalankan model ONNX | 131 angka | Peluang tiap label |
| `Smoother` | Perataan peluang dan hitungan tahan | Peluang dan waktu | Label, keyakinan, lama bertahan |
| `FingerCoach` | Petunjuk perbaikan jari | Titik tangan dan huruf target | Maksimal 2 petunjuk |
| `SessionMachine` | Status sesi latihan | Kejadian | Status baru dan efek |
| `ProgressStore` | Menyimpan hasil untuk tamu atau akun | Hasil kuis dan sesi | Progress terbaru |

```text
FrameResult
  tMs            waktu monoton dalam milidetik
  imageWidth     lebar frame mentah
  imageHeight    tinggi frame mentah
  hands          0 sampai 2 Hand
Hand
  landmarks      21 titik {x, y, z}, x dan y 0..1 pada frame mentah
  handedness     "Left" atau "Right" (tangan milik subjek)
  handednessScore 0..1
Prediction
  label          huruf atau "_NONE"
  confidence     0..1
  heldMs         lama label bertahan
```

## 8. Struktur repo dan aturan koding

Satu repo berisi tiga bagian yang tegas: `web/` untuk aplikasi, `ml/` untuk pipeline model, `content/` untuk materi.

```text
web-isyarat/
  CLAUDE.md
  README.md
  docs/
    BRIEF.md  DECISIONS.md  VERSIONS.md  GATES.md
    FEATURE_SPEC.md  PRIVACY.md  CREDITS.md
  content/
    schema/                  skema konten (dibagi web dan skrip)
    modules/bisindo/b1.json  satu file per modul
    modules/sibi/s1.json
    signs/bisindo.json       daftar isyarat per sistem
    signs/sibi.json
  web/
    src/app/                 rute Next.js
    src/proxy.ts             penyegaran sesi Supabase
    src/components/          komponen UI umum
    src/features/learn/      materi dan pemutar video
    src/features/quiz/       generator, penilaian, UI
    src/features/review/     jadwal ulang
    src/features/dictionary/
    src/features/progress/
    src/features/account/
    src/features/practice/
      camera/  detector/  features/  classifier/
      smoother/  coach/  machine/  ui/  config.ts
    src/lib/supabase/  src/lib/validation/  src/lib/messages.ts
    public/models/<modelId>/<version>/model.onnx, meta.json, refs.json
    public/mediapipe/        wasm dan hand_landmarker.task
    public/ort/              file wasm ONNX Runtime
    tests/unit/  tests/e2e/  tests/fixtures/
  ml/
    requirements.txt
    src/isyarat_ml/
      audit.py  extract.py  features.py  split.py  train.py
      evaluate.py  export.py  parity.py  record.py
    tests/
    data/                    TIDAK di-commit: raw/ interim/ processed/
    reports/                 metrik, confusion matrix, model card
  supabase/migrations/
  scripts/
    validate-content.ts  check-videos.ts  copy-wasm.mjs
  .github/workflows/ci.yml
```

### Aturan koding

- TypeScript strict. `any` hanya dengan komentar alasan.
- Logika inti (fitur, perataan, mesin status, penilaian, jadwal ulang) tidak mengimpor React, DOM, atau Supabase.
- Semua angka ambang berada di `practice/config.ts`. Tidak ada angka ajaib di komponen.
- Galat memakai kode bertipe. Pesan bahasa Indonesia terkumpul di `lib/messages.ts`.
- Waktu disuntikkan sebagai parameter (`nowMs`, `today`) supaya bisa diuji.
- Komponen yang menyentuh kamera atau model bertanda `use client` dan dimuat tanpa SSR.
- Commit memakai format conventional commits, misalnya `feat(practice): add hold timer`.
- `ml/data/`, `.env*`, dan rekaman pribadi masuk `.gitignore` sejak commit pertama.

### Konstanta awal

Semua nilai di bawah berstatus usulan dan disetel ulang setelah pengujian di Fase 4.

| Konstanta | Nilai awal | Arti |
| --- | --- | --- |
| `CAMERA_WIDTH`, `CAMERA_HEIGHT` | 640, 480 | Ukuran frame yang diminta |
| `CAMERA_FPS` | 30 | Laju frame yang diminta |
| `NUM_HANDS` | 2 | Jumlah tangan maksimum |
| `MIN_DETECTION`, `MIN_PRESENCE`, `MIN_TRACKING` | 0,5 | Sama dengan bawaan MediaPipe |
| `MIN_PALM_SCALE` | 0,05 | Telapak lebih kecil dari ini (relatif tinggi frame) dianggap terlalu jauh |
| `CONFIDENCE_THRESHOLD` | 0,8 | Ditimpa nilai dari `meta.json` model |
| `HOLD_MS` | 1000 | Lama label harus bertahan |
| `DROPOUT_TOLERANCE_MS` | 150 | Kedipan yang masih dimaafkan |
| `EMA_ALPHA` | 0,4 | Bobot frame terbaru saat perataan |
| `ITEMS_PER_SESSION` | 10 | Soal per sesi |
| `ITEM_TIMEOUT_MS` | 20000 | Lalu tawarkan contoh atau lewati |
| `SUCCESS_COOLDOWN_MS` | 800 | Jeda setelah benar |
| `MIN_ACCEPTABLE_FPS` | 15 | Di bawah ini tampil peringatan |

## 9. Halaman, rute, dan spesifikasi layar

Ada 17 rute utama. Setiap halaman wajib punya empat keadaan yang dirancang: memuat, kosong, galat, dan berhasil.

### Daftar rute

| Rute | Halaman | Akses | Fase |
| --- | --- | --- | --- |
| `/` | Beranda | Semua | 1 |
| `/belajar` | Pilih sistem | Semua | 1 |
| `/belajar/[system]` | Daftar modul dan pelajaran | Semua | 1 |
| `/belajar/[system]/[lesson]` | Pelajaran | Semua | 1 |
| `/belajar/[system]/[lesson]/kuis` | Kuis dan hasil | Semua | 2 |
| `/ulang` | Antrean ulang hari ini | Semua | 2 |
| `/progress` | Ringkasan belajar | Semua | 2 |
| `/masuk` | Login | Tamu | 1 |
| `/akun` | Pengaturan, unduh data, hapus akun | Login | 2 |
| `/kamus` | Pencarian isyarat | Semua | 3 |
| `/kamus/[system]/[sign]` | Detail isyarat | Semua | 3 |
| `/latihan` | Persiapan latihan webcam | Semua, desktop | 4 |
| `/latihan/sesi` | Sesi webcam dan ringkasan | Semua, desktop | 4 |
| `/tentang` | Tentang, BISINDO dan SIBI, kredit | Semua | 1 |
| `/privasi` | Penjelasan data dan kamera | Semua | 1 |
| `/studi-kasus` | Cerita proyek untuk portofolio | Semua | 5 |
| `/lab/kamera` | Alat uji: titik tangan, FPS, fitur | Hanya development | 4 |

### Beranda

- Isi: satu kalimat tujuan, dua kartu sistem, tombol `Mulai belajar`, tombol `Coba latihan webcam`, catatan privasi singkat.
- Pengguna lama melihat kartu `Lanjutkan` dan jumlah ulangan hari ini.
- Selesai kalau pengguna baru sampai ke pelajaran pertama dalam maksimal 3 klik.

### Daftar modul

- Isi: modul berurutan, tiap pelajaran dengan status, perkiraan menit, dan jumlah isyarat.
- Modul tanpa video ditampilkan sebagai `segera hadir`, tidak bisa diklik.
- Pelajaran terkunci menjelaskan syarat pembukanya.

### Pelajaran

- Isi: tujuan, pemutar isyarat, daftar isyarat di samping, kartu info (sistem, daerah, sumber, status tinjauan), tombol `Sudah paham`, lalu bagian ejaan kata dan tombol `Mulai kuis`.
- Keyboard: panah kiri dan kanan pindah isyarat, `R` ulang, `1` `2` `3` ganti kecepatan.
- Galat video: kalau pemutar gagal, tampil tautan buka di YouTube dan tombol lapor.
- Selesai kalau semua isyarat bisa diputar sebagai potongan terpisah.

### Kuis dan hasil

- Satu soal per layar, penunjuk `3 dari 10`, tombol `Periksa`, lalu umpan balik teks dan ikon.
- Keluar di tengah kuis meminta konfirmasi. Percobaan yang belum selesai tidak disimpan.
- Hasil: skor, status lulus, daftar soal salah dengan tombol putar ulang, tombol `Ulangi` dan `Pelajaran berikutnya`.

### Antrean ulang dan progress

- Antrean: maksimal 20 isyarat jatuh tempo, yang paling lama menunggu lebih dulu. Keadaan kosong menyebut tanggal ulangan berikutnya.
- Progress: pelajaran lulus per sistem, ulangan jatuh tempo, 5 isyarat terlemah, riwayat kuis dan sesi webcam.

### Kamus dan detail

- Kamus: kotak cari yang langsung fokus, saringan, daftar abjad, hasil berupa kartu kata dengan label sistem.
- Kosong: `Belum ada isyarat untuk kata ini` dan tombol minta ditambahkan.
- Detail: video, label, sumber, status, isyarat satu modul, tombol bandingkan kalau ada pasangan di sistem lain, tombol lapor.

### Persiapan latihan

- Pilih sistem, kelompok huruf, dan tangan dominan.
- Panel privasi: video diproses di perangkat, tidak dikirim, tidak disimpan.
- Daftar cek: ruangan terang, tangan terlihat penuh, jarak sekitar satu lengan.
- Tombol `Nyalakan kamera` baru memicu dialog izin browser.
- Di layar sempit atau perangkat sentuh tampil penjelasan bahwa versi 1 untuk laptop dan komputer.

### Sesi latihan

```text
+------------------------------------------------------------------+
| Latihan SIBI · Huruf A-E          Soal 3/10    [Jeda]  [Keluar]  |
+--------------------------------+---------------------------------+
| Huruf target: C                | Kamera (cermin) + titik tangan  |
| [video contoh, bisa diulang]   |                                 |
|                                | Terbaca: C        Keyakinan 86% |
| [Lihat contoh]  [Lewati]       | Tahan: ####------               |
+--------------------------------+---------------------------------+
| Petunjuk: tekuk telunjuk sedikit                                 |
| Video diproses di perangkat ini dan tidak dikirim ke mana pun    |
+------------------------------------------------------------------+
```

- Keyboard: `Spasi` jeda, `N` lewati, `C` lihat contoh, `Esc` keluar.
- Ringkasan: benar, salah, dilewati, waktu rata-rata per huruf, huruf yang perlu diulang, tombol `Latih lagi`.

### Akun, tentang, dan privasi

- Akun: nama tampilan, tangan dominan, sistem favorit, tema, tombol unduh data (JSON), tombol hapus akun dengan konfirmasi ketik ulang.
- Tentang: penjelasan dua sistem, daftar kredit video dan dataset beserta lisensinya.
- Privasi: data apa yang disimpan, di mana, berapa lama, cara menghapus.

## 10. Desain antarmuka dan aksesibilitas

Desainnya visual lebih dulu: video besar, status terbaca tanpa suara, dan tidak ada informasi yang hanya dibedakan oleh warna.

### Prinsip

1. Video peraga adalah elemen terbesar di layar belajar.
2. Setiap umpan balik memakai ikon, teks, dan warna sekaligus.
3. Satu layar, satu tugas utama, satu tombol utama.
4. Kesalahan diperlakukan sebagai bagian dari latihan. Bahasanya tidak menghakimi.
5. Status kamera selalu terlihat: mati, menyala, atau dijeda.

### Token awal (usulan, wajib lolos uji kontras)

| Token | Terang | Gelap | Dipakai untuk |
| --- | --- | --- | --- |
| `bg` | #FAFAF7 | #0F1216 | Latar halaman |
| `surface` | #FFFFFF | #181D23 | Kartu dan panel |
| `text` | #1B1F24 | #E8ECF1 | Teks utama |
| `muted` | #5B6470 | #A3ADBA | Teks pendamping |
| `primary` | #1D5FD1 | #7FB0FF | Tombol utama dan fokus |
| `success` | #1E7A46 | #6FD39B | Benar |
| `warning` | #8A5200 | #F2BE5C | Perlu perhatian |
| `danger` | #B3261E | #FF9B92 | Galat dan hapus |
| `bisindo` | #6B3FA0 | #C9A6F5 | Label BISINDO |
| `sibi` | #0F6B63 | #6FD6CB | Label SIBI |

Font usulan: Plus Jakarta Sans untuk teks, font monospace bawaan untuk halaman lab. Skala jarak kelipatan 4 px, sudut 8 px untuk kontrol dan 12 px untuk kartu.

### Komponen inti

| Komponen | Isi | Keadaan yang harus ada |
| --- | --- | --- |
| `SignPlayer` | Potongan video, ulang, kecepatan | Memuat, siap, galat, video tidak tersedia |
| `SystemBadge` | Label BISINDO atau SIBI | Dua varian, teks selalu tampil |
| `ReviewStatusBadge` | Status tinjauan | Belum ditinjau, dicek sendiri, ditinjau komunitas, ditolak |
| `LessonCard` | Judul, status, menit, jumlah isyarat | Terkunci, terbuka, sedang, lulus, segera hadir |
| `ChoiceList` | Pilihan jawaban | Netral, dipilih, benar, salah, terkunci |
| `ConfidenceMeter` | Bilah dan angka | Tidak terbaca, rendah, cukup |
| `HoldRing` | Hitungan tahan | Kosong, mengisi, penuh |
| `CameraStage` | Video cermin dan kanvas titik | Mati, meminta izin, menyala, dijeda, terputus |
| `HintPanel` | Maksimal 2 petunjuk | Kosong, aktif |
| `ProgressBar` unduhan | Persentase muat model | Berjalan, selesai, gagal dan bisa diulang |

### Tata letak

- Desain utama untuk lebar 1280 sampai 1440 px.
- Materi, kuis, dan kamus tetap nyaman di 360 px.
- Sesi latihan membutuhkan minimal 1024 px. Di bawah itu tampil penjelasan.

### Daftar periksa aksesibilitas (target WCAG 2.2 AA)

- Semua fungsi bisa dipakai dengan keyboard, fokus terlihat jelas.
- Tidak ada petunjuk yang hanya berupa suara. Versi 1 tidak memakai suara sama sekali.
- Perubahan status latihan diumumkan lewat `aria-live` sopan, dibatasi satu pengumuman per 1,5 detik.
- Animasi mengikuti `prefers-reduced-motion`. Tidak ada kilatan.
- Target klik minimal 24 px, tombol utama minimal 44 px.
- Teks bisa diperbesar sampai 200% tanpa terpotong.
- Atribut bahasa halaman `id`.

### Teks antarmuka kunci

| Situasi | Teks |
| --- | --- |
| Sebelum izin kamera | `Kamera dipakai untuk membaca bentuk tangan. Gambarnya diproses di perangkat ini dan tidak dikirim.` |
| Izin ditolak | `Kamera belum diizinkan. Buka ikon kunci di bilah alamat, izinkan kamera, lalu coba lagi.` |
| Tidak ada tangan | `Tangan belum terlihat. Masukkan seluruh telapak ke bingkai.` |
| Terlalu jauh | `Dekatkan tangan sedikit.` |
| Ruangan gelap | `Cahaya kurang. Nyalakan lampu atau hadap ke sumber cahaya.` |
| Menahan | `Bagus, tahan posisi.` |
| Benar | `Benar: huruf C.` |
| Stabil tapi salah | `Terbaca E, targetnya C. Coba petunjuk di bawah.` |
| Waktu habis | `Belum terbaca. Lihat contoh atau lewati dulu.` |
| Konten belum ditinjau | `Isyarat ini belum ditinjau orang Tuli atau pengajar.` |

## 11. Kurikulum dan format konten

Kurikulum mengikuti dokumen [Roadmap dan Materi](https://claude.ai/artifact/VvPK4Z6xwoa1fm8uAB8B2Z): sembilan modul BISINDO dan lima modul SIBI, ditambah pengantar budaya Tuli. Daftar kata di bawah adalah draf yang harus diperiksa peninjau.

### Level 0: pengantar (dipakai kedua jalur)

- Sebutan `Tuli` sebagai identitas, dan kebiasaan menanyakan sebutan yang dipilih seseorang.
- Memanggil perhatian dengan lambaian atau tepukan ringan di bahu.
- Menjaga kontak mata dan memastikan wajah serta tangan terlihat terang.
- Tetap berbicara kepada orang Tuli saat ada juru bahasa isyarat.
- Lima unsur isyarat dari bagian 4.

### Jalur BISINDO

| Modul | Isi draf | Latihan khas | Video awal | Fase |
| --- | --- | --- | --- | --- |
| B1 Abjad | A sampai Z dalam 5 pelajaran dan 1 ulasan | Eja nama sendiri | [Abjad A-Z, Surabaya](https://www.youtube.com/watch?v=YbIIcyWKX9k) | 1 |
| B2 Angka | 0 sampai 10, belasan, puluhan, ratusan | Sebut umur dan harga | [Angka](https://www.youtube.com/watch?v=5UN60jB4eKg) | 1 |
| B3 Sapaan | halo, apa kabar, baik, saya, kamu, nama, terima kasih, maaf, tolong | Perkenalan 30 detik | [Perkenalan dan kata sifat](https://www.youtube.com/watch?v=lio9OmhZa5I) | 1 |
| B4 Keluarga | ayah, ibu, kakak, adik, anak, kakek, nenek, teman | Ceritakan keluarga | [Keluarga](https://www.youtube.com/watch?v=4icuKB1w5Z0) | 1 |
| B5 Kata tanya | apa, siapa, di mana, kapan, kenapa, bagaimana, berapa | Tanya jawab | Belum ada | 5 |
| B6 Waktu | hari ini, kemarin, besok, nama hari, pagi, siang, malam | Susun jadwal | Belum ada | 5 |
| B7 Aktivitas | makan, minum, tidur, belajar, kerja, pergi, rumah, sekolah, kantor | Ceritakan satu hari | Belum ada | 5 |
| B8 Perasaan | senang, sedih, marah, capek, sakit, bagus | Peragakan dengan ekspresi | [Perkenalan dan kata sifat](https://www.youtube.com/watch?v=lio9OmhZa5I) | 5 |
| B9 Percakapan | kenalan, tanya arah, beli di warung | Rekam diri di ponsel sendiri, minta masukan | Belum ada | 5 |

### Jalur SIBI

| Modul | Isi draf | Latihan khas | Sumber awal | Fase |
| --- | --- | --- | --- | --- |
| S1 Abjad | A sampai Z satu tangan | Eja nama sendiri | [Abjad dan angka, SLBN Bogor](https://www.youtube.com/watch?v=kbr0_Qd2nhg) | 3 |
| S2 Angka | 1 sampai 20, puluhan, ratusan, ribuan | Kuis angka acak | Video yang sama dengan S1 | 3 |
| S3 Kosakata dasar | Tema sejajar dengan B3 sampai B8 | Bandingkan dengan BISINDO | [Kamus SIBI](https://pmpk.kemdikbud.go.id/sibi/) | 3 |
| S4 Imbuhan | me-, ber-, di-, -kan, -an, -nya | Ubah `makan` menjadi `makanan` | Kamus SIBI | 5 |
| S5 Kalimat | Kalimat berimbuhan sederhana | Peragakan 5 kalimat | Belum ada | 5 |

Semua video di atas dipilih dari judul dan deskripsi, belum ditonton. Perbandingan [abjad BISINDO dan SIBI](https://www.youtube.com/watch?v=bEwC4D18vdA) bisa dipakai di Level 0 setelah pembuatnya dicek. Entri Kamus SIBI belum diverifikasi.

### Pembagian pelajaran B1 dan S1

| Pelajaran | Huruf | Kata ejaan (hanya huruf yang sudah diajarkan) |
| --- | --- | --- |
| 1 | A B C D E | ADA, BACA, BEDA, CABE |
| 2 | F G H I J | HAJI, BIJI, GAJAH, DADA |
| 3 | K L M N O | NAMA, KOLAM, LEMON, BOLA |
| 4 | P Q R S T | PASAR, TOPI, RASA, SAPI |
| 5 | U V W X Y Z | UANG, WAYANG, ZEBRA, VAKSIN |
| Ulasan | A sampai Z | Nama sendiri dan nama kota |

### Anatomi satu pelajaran

1. Tujuan: maksimal 3 kalimat yang bisa diuji.
2. Isyarat satu per satu: potongan video, ulang, pelan, kartu info.
3. Ingat kembali: video diputar tanpa label, pengguna menebak sebelum membuka jawaban.
4. Gabungkan: ejaan kata untuk abjad, frasa pendek untuk kosakata.
5. Kuis 10 soal.

### Format file konten

```json
{
  "slug": "bisindo-huruf-a",
  "system": "bisindo",
  "gloss": "A",
  "aliases": [],
  "type": "letter",
  "category": "abjad",
  "region": null,
  "isMotion": false,
  "handsUsed": null,
  "video": { "youtubeId": "YbIIcyWKX9k", "startSec": null, "endSec": null },
  "source": { "title": null, "channel": null, "url": "https://www.youtube.com/watch?v=YbIIcyWKX9k" },
  "review": { "status": "unreviewed", "reviewer": null, "date": null },
  "description": null
}
```

```json
{
  "code": "b1",
  "system": "bisindo",
  "title": "Abjad",
  "order": 1,
  "lessons": [
    {
      "slug": "bisindo-b1-1",
      "title": "Huruf A sampai E",
      "objectives": ["Mengenali A sampai E dari video", "Memperagakan A sampai E"],
      "signs": ["bisindo-huruf-a", "bisindo-huruf-b", "bisindo-huruf-c", "bisindo-huruf-d", "bisindo-huruf-e"],
      "words": ["ADA", "BACA", "BEDA", "CABE"],
      "published": false
    }
  ]
}
```

### Aturan validasi (build gagal kalau dilanggar)

- `slug` unik. Semua isyarat yang disebut pelajaran harus ada.
- Pelajaran `published` hanya boleh memuat isyarat yang punya `youtubeId`, `startSec`, `endSec` (selesai lebih besar dari mulai), dan sumber lengkap.
- Isyarat berstatus `rejected` tidak boleh ada di pelajaran terbit.
- Kata ejaan hanya memakai huruf dari pelajaran itu atau sebelumnya.
- Status yang sah: `unreviewed`, `self_checked`, `community_reviewed`, `rejected`.

`scripts/check-videos.ts` memeriksa berkala apakah tiap video masih ada dan masih boleh ditanam.

## 12. Kuis, progress, dan kamus

Kuis dan progress dibangun sebelum webcam karena risikonya jauh lebih kecil. Di akhir Fase 2 web sudah layak dipamerkan.

### Jenis soal

| Kode | Nama | Tampil | Jawaban | Mulai |
| --- | --- | --- | --- | --- |
| `guess_meaning` | Tebak arti | Satu video | Pilih 1 dari 4 teks | Fase 2 |
| `pick_sign` | Pilih isyarat | Satu kata, satu pemutar dengan tab A, B, C, D | Pilih tab yang cocok | Fase 2 |
| `fingerspell` | Baca ejaan jari | Rangkaian potongan huruf berurutan | Ketik katanya | Fase 2 |
| `perform` | Peragakan | Satu huruf target | Kamera | Fase 4 |

Hanya satu pemutar YouTube aktif per layar, supaya halaman tetap ringan. Jenis Peragakan hanya dipakai di sesi webcam, tidak dicampur ke kuis biasa.

### Aturan pembuat soal

- 10 soal per kuis: 7 dari pelajaran ini, 3 dari pelajaran sebelumnya. Pelajaran pertama memakai 10 soal sendiri. Pelajaran ulasan mengambil 10 isyarat acak dari seluruh modul dan tidak wajib mencakup semuanya.
- Tiap isyarat pelajaran muncul minimal sekali, jadi satu pelajaran berisi maksimal 7 isyarat dan modul kosakata dipecah.
- Pengecoh diambil dari modul yang sama, tanpa duplikat, dengan prioritas pasangan yang sering tertukar (daftar di konten).
- Posisi jawaban benar diacak. Isyarat yang sama tidak ditanya dua kali berturutan.
- Pembuat soal menerima benih acak sehingga bisa diuji ulang.
- Jawaban ejaan tidak peka huruf besar dan spasi di ujung.

### Penilaian

- 1 poin per soal, tanpa pengurangan, tanpa batas waktu. Waktu jawab hanya dicatat.
- Lulus kalau skor minimal 8. Skor terbaik yang disimpan sebagai skor pelajaran.
- Untuk pengguna login, server menghitung ulang skor dari pasangan isyarat yang ditanya dan yang dipilih. Skor dari klien tidak dipercaya.

### Status pelajaran

| Status | Berubah ketika |
| --- | --- |
| `locked` | Pelajaran sebelumnya di modul belum lulus |
| `open` | Pelajaran pertama modul, atau pelajaran sebelumnya lulus |
| `in_progress` | Pelajaran pernah dibuka |
| `passed` | Kuis lulus, atau sesi webcam pelajaran itu mencapai 8 dari 10 dan semua hurufnya bisa dinilai kamera. Tidak pernah turun lagi |

Setiap sistem punya urutan sendiri. Mode demo (`?demo=1`, tamu saja) membuka semua pelajaran untuk penilai.

### Jadwal ulang

| Kejadian | Tahap lama | Tahap baru | Jatuh tempo |
| --- | --- | --- | --- |
| Isyarat salah di kuis atau latihan | Belum ada | 0 | Besok |
| Ulangan benar | 0 | 1 | 3 hari lagi |
| Ulangan benar | 1 | 2 | 7 hari lagi |
| Ulangan benar | 2 | Selesai | Keluar dari antrean |
| Salah kapan pun | 0, 1, atau 2 | 0 | Besok |

Tanggal dihitung menurut zona waktu pengguna (bawaan `Asia/Jakarta`). Jawaban benar pada isyarat yang belum jatuh tempo tidak menaikkan tahap.

### Progress tamu dan penggabungan

- Disimpan di `localStorage` dengan kunci berversi, misalnya `isyarat:v1:progress`. Semua baca dan tulis dibungkus `try/catch`.
- Saat login: status lulus digabung (gabungan keduanya), skor terbaik diambil yang tertinggi, antrean ulang memakai tahap terendah dan tanggal terdekat.
- Setelah gabung berhasil, data tamu ditandai sudah dipindahkan agar tidak digabung dua kali.

### Ringkasan progress

- Pelajaran lulus dibanding total, per sistem.
- Jumlah ulangan jatuh tempo hari ini.
- 5 isyarat terlemah: persentase salah tertinggi dengan minimal 3 percobaan.
- Riwayat 20 kuis dan sesi terakhir.
- Rentetan hari (prioritas `Nanti`).

### Kamus

| Aspek | Aturan |
| --- | --- |
| Sumber | Indeks dibuat saat build dari file konten |
| Pencarian | Huruf kecil, spasi dirapikan. Urutan: sama persis, awalan, mengandung, lalu sinonim |
| Saringan | Sistem, kategori, jenis (huruf, angka, kata, frasa), daerah |
| Alamat | Kata cari dan saringan tersimpan di query string |
| Perbandingan | Pasangan ditemukan lewat `gloss` yang sama di kedua sistem |
| Lapor | Alasan: bentuk keliru, daerah salah, video rusak, lainnya. Teks maksimal 500 karakter |
| Kecepatan | Hasil muncul di bawah 200 ms setelah mengetik |

Pencarian berjalan di browser selama entri masih ratusan. Pindah ke pencarian server hanya kalau indeksnya mulai terasa berat.

## 13. Latihan webcam: kamera, status sesi, dan galat

Sesi latihan dikendalikan satu mesin status murni. Kamera dan model hanya mengirim kejadian ke mesin itu.

### Peta status

&#91;embedded content: mesin status sesi latihan\]

Status `cameraLost` bisa datang dari status mana pun dan mengembalikan sesi ke `requesting`. Status itu tidak digambar supaya peta tetap terbaca. Jalan keluar dari status jeda dan waktu habis ada di tabel di bawah.

### Daftar status

| Status | Arti | Yang dilihat pengguna | Keluar ke |
| --- | --- | --- | --- |
| `checking` | Cek HTTPS, API kamera, ukuran layar | Pemuat singkat | `requesting`, `blocked` |
| `requesting` | Menunggu izin | Penjelasan privasi dan dialog browser | `loading`, `blocked` |
| `loading` | Memuat WASM, model deteksi, model huruf | Bilah progres | `ready`, `blocked` |
| `ready` | Cek tangan dan cahaya | Panduan posisi, tombol `Mulai` | `prompting` |
| `prompting` | Menampilkan target | Huruf dan video contoh | `detecting`, `paused` |
| `detecting` | Membaca frame | Titik tangan dan keyakinan | `holding`, `paused`, `timeout` |
| `holding` | Label sama sedang bertahan | Cincin terisi | `success`, `wrong`, `detecting` |
| `wrong` | Stabil tetapi bukan target | Petunjuk jari | `detecting` |
| `timeout` | 20 detik tanpa berhasil | Tombol contoh dan lewati | `detecting`, `prompting`, `summary` |
| `success` | Target tercapai | Tanda benar selama 800 ms | `prompting`, `summary` |
| `paused` | Tombol jeda atau tab disembunyikan | Layar jeda | Status sebelumnya |
| `cameraLost` | Trek video berakhir | Tombol sambungkan ulang | `requesting` |
| `summary` | Soal habis atau pengguna keluar | Ringkasan | `saved` |
| `saved` | Hasil tersimpan | Tombol latih lagi | Selesai |
| `blocked` | Tidak bisa lanjut | Pesan sesuai kode galat | `checking` lewat coba lagi |

### Penyiapan kamera

- Batasan: `width` 640, `height` 480, `frameRate` 30 sebagai nilai ideal, `facingMode: user`, `audio: false`.
- Kamera hanya bisa dipakai di konteks aman: HTTPS atau `localhost`. Membuka lewat alamat IP lokal dengan HTTP tidak akan jalan.
- Daftar perangkat dibaca setelah izin diberikan. Kalau kamera lebih dari satu, ada pemilih.
- Cermin hanya pada tampilan (CSS). Frame yang masuk ke deteksi tidak dibalik.
- Semua trek dihentikan saat keluar halaman, saat sesi selesai, dan saat komponen dibongkar.
- Saat tab disembunyikan, deteksi berhenti dan sesi dijeda.

### Kode galat

| Kode | Sumber | Pesan intinya | Tindakan aplikasi |
| --- | --- | --- | --- |
| `INSECURE_CONTEXT` | `navigator.mediaDevices` tidak ada | Buka lewat HTTPS | Tawarkan mode tanpa kamera |
| `PERMISSION_DENIED` | `NotAllowedError` | Kamera belum diizinkan | Panduan per browser, coba lagi |
| `NO_CAMERA` | `NotFoundError` | Kamera tidak ditemukan | Coba lagi setelah disambungkan |
| `CAMERA_BUSY` | `NotReadableError` | Kamera dipakai aplikasi lain | Minta tutup aplikasi rapat atau perekam |
| `CONSTRAINT_FAILED` | `OverconstrainedError` | (tidak ditampilkan) | Ulangi sekali tanpa batasan ukuran |
| `CAMERA_LOST` | Kejadian `ended` pada trek | Kamera terputus | Status `cameraLost` |
| `ASSET_FAILED` | Unduhan WASM atau model gagal | Gagal memuat | Coba lagi dengan jeda bertambah |
| `GPU_UNAVAILABLE` | Delegate GPU gagal | (tidak ditampilkan) | Pindah ke CPU, catat di lab |
| `MODEL_MISMATCH` | Versi fitur atau checksum beda | Model tidak cocok | Jangan jalankan, tampilkan muat ulang |
| `TOO_SLOW` | Di bawah 15 fps selama 5 detik | Perangkat kewalahan | Turunkan laju deteksi, sarankan tutup tab lain |
| `SMALL_SCREEN` | Lebar di bawah 1024 px atau perangkat sentuh | Pakai laptop | Arahkan ke materi dan kuis |

### Pemeriksaan lingkungan sebelum dan selama latihan

| Pemeriksaan | Cara | Pesan kalau gagal |
| --- | --- | --- |
| Cahaya | Kecerahan rata-rata dari frame yang diperkecil, tiap 1 detik | Cahaya kurang |
| Jarak | Skala telapak di bawah `MIN_PALM_SCALE` | Dekatkan tangan |
| Posisi | Titik menempel di tepi frame | Geser ke tengah |
| Jumlah tangan | Huruf target butuh 2 tangan tetapi hanya 1 terdeteksi | Tampilkan kedua tangan |

Ambang cahaya dan tepi ditentukan lewat percobaan di halaman lab.

### Aturan hitung tahan

```text
setiap hasil prediksi pada waktu t:
  p        = ema(p, peluang, EMA_ALPHA)
  label    = argmax(p), yakin = max(p)
  jika label != _NONE dan yakin >= ambang:
      jika label != kandidat: kandidat = label, mulai = t
      terakhirSah = t
      lama = t - mulai
  selain itu jika t - terakhirSah > DROPOUT_TOLERANCE_MS:
      kandidat = kosong, lama = 0
  jika lama >= HOLD_MS:
      jika kandidat == target: kejadian BENAR
      selain itu: kejadian SALAH_STABIL (sekali per kandidat)
```

- Hitungan berbasis waktu, bukan jumlah frame, supaya sama di laptop cepat dan lambat.
- Setelah `BENAR`, perataan dan kandidat dikosongkan, lalu ada jeda 800 ms.
- Kalau tidak ada tangan, perataan dikosongkan.

### Susunan sesi

- 10 soal dari kelompok huruf yang dipilih, tanpa huruf yang sama berturutan. Sesi juga bisa dimulai dari pelajaran abjad, dengan target huruf pelajaran itu.
- Huruf yang jatuh tempo ulang dan yang paling sering salah mendapat porsi lebih.
- Huruf yang dimatikan oleh model (akurasi rendah) tidak pernah muncul.
- Hasil per soal: `correct`, `skipped`, `timeout`. Jumlah percobaan salah dicatat terpisah.
- Benar tanpa salah sebelumnya dihitung 1 poin penuh. Pernah salah atau lewat membuat huruf masuk antrean ulang.

## 14. Pipeline deteksi, fitur, dan inferensi

Setiap frame melewati empat tahap: deteksi tangan, penghitungan fitur, klasifikasi, dan perataan. Tahap fitur harus menghasilkan angka yang sama di Python dan di browser.

### Urutan memuat aset

1. Ambil `meta.json` model dan cocokkan `featureSpec`.
2. Muat file WASM MediaPipe, lalu [model Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) yang sudah disalin ke `public/mediapipe/`.
3. Muat WASM ONNX Runtime dan `model.onnx`, lalu cocokkan checksum `sha256`.
4. Jalankan satu inferensi pemanasan dengan masukan nol.
5. Baru pindah ke status `ready`.

Semua aset disajikan dari domain sendiri. Path model memuat nomor versi sehingga aman di-cache `immutable`. Total unduhan pertama diperkirakan belasan sampai puluhan MB, dan angka pastinya diukur di tiket F4-01.

### Konfigurasi Hand Landmarker

| Opsi | Nilai | Catatan |
| --- | --- | --- |
| `runningMode` | `VIDEO` | Dipanggil dengan `detectForVideo` dan waktu yang selalu naik |
| `numHands` | 2 | Bawaannya 1 |
| `minHandDetectionConfidence` | 0,5 | Bawaan |
| `minHandPresenceConfidence` | 0,5 | Bawaan |
| `minTrackingConfidence` | 0,5 | Bawaan |
| `delegate` | GPU, cadangan CPU | Cek perilakunya pada versi yang terpasang |

Acuan: [dokumentasi Hand Landmarker untuk web](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker/web_js).

### Peta 21 titik

| Indeks | Bagian |
| --- | --- |
| 0 | Pergelangan |
| 1 sampai 4 | Ibu jari, dari pangkal ke ujung |
| 5 sampai 8 | Telunjuk |
| 9 sampai 12 | Jari tengah |
| 13 sampai 16 | Jari manis |
| 17 sampai 20 | Kelingking |

### Label tangan kiri dan kanan

- Label merujuk ke tangan orang di depan kamera, dan bisa terbalik kalau gambar masukan sudah dicerminkan. Karena itu deteksi memakai frame mentah, cermin hanya di tampilan.
- Sebelum menulis fitur, angkat tangan kanan di halaman lab dan catat label yang muncul. Kalau terbalik, setel `HANDEDNESS_SWAP`. Ulangi uji yang sama di Python.
- Dataset publik bisa berisi gambar yang sudah dicerminkan. Audit mencatat sebaran label tangan per huruf.

### Loop frame

```text
ulang selama sesi aktif:
  tunggu frame baru (requestVideoFrameCallback, cadangan requestAnimationFrame)
  jika video.currentTime sama dengan sebelumnya: lewati
  jika deteksi sebelumnya belum selesai: lewati
  t = performance.now()
  hasil = detector.detect(video, t)
  fitur = extract(hasil, lebar, tinggi, tanganDominan)
  jika fitur ditolak:
      smoother.reset(); kirim TANPA_TANGAN atau TERLALU_JAUH
  selain itu:
      peluang = classifier.run(fitur)
      kejadian = smoother.update(peluang, t)
  mesinStatus.kirim(kejadian)
  gambar titik di kanvas
```

### Thread utama atau worker

Panggilan deteksi di web bersifat sinkron, sehingga bisa membuat tampilan tersendat. Tiket F4-01 membandingkan dua cara dengan waktu yang dibatasi.

| Pilihan | Dipakai kalau |
| --- | --- |
| Thread utama | Rata-rata minimal 15 fps dan tombol tetap merespons di bawah 100 ms |
| Web Worker | Thread utama tersendat. Ada [laporan masalah `importScripts` pada module worker](https://github.com/google-ai-edge/mediapipe/issues/5257), jadi uji dulu pada versi yang terpasang |

### Spesifikasi fitur `f1`

Koordinat diskalakan sesuai rasio frame, dengan `W` lebar dan `H` tinggi:

```latex
X_i = x_i \cdot \frac{W}{H}, \qquad Y_i = y_i, \qquad Z_i = z_i \cdot \frac{W}{H}
```

1. Skalakan semua titik seperti rumus di atas.
2. Kalau pengguna memilih tangan dominan kiri, cerminkan sumbu X semua titik dan tukar label tangan.
3. Kalau hanya satu tangan terdeteksi dan labelnya kiri, cerminkan sumbu X dan perlakukan sebagai kanan.
4. Slot A untuk tangan kanan, slot B untuk tangan kiri. Kalau dua tangan berlabel sama, skor tertinggi memegang label itu dan yang lain mengisi slot satunya.
5. Hitung skala telapak tiap tangan. Tangan dengan skala di bawah `MIN_PALM_SCALE` diabaikan.
6. Geser pergelangan ke titik nol, lalu bagi semua titik dengan skala.

```latex
s = \lVert p_9 - p_0 \rVert, \qquad q_i = \frac{p_i - p_0}{s}
```

7. Kalau ada dua tangan, hitung posisi relatif antar pergelangan.

```latex
r = \frac{p_0^{B} - p_0^{A}}{(s_A + s_B) / 2}
```

| Indeks vektor | Isi | Kalau tidak ada |
| --- | --- | --- |
| 0 sampai 62 | Slot A: 21 titik x (x, y, z) | Nol |
| 63 sampai 125 | Slot B: 21 titik x (x, y, z) | Nol |
| 126 sampai 128 | Vektor `r` antar pergelangan | Nol |
| 129 | Slot A terisi | 0 |
| 130 | Slot B terisi | 0 |

- Rotasi tidak dinormalisasi, karena arah telapak ikut membedakan huruf.
- Komponen z pada `r` hampir nol karena z diukur dari pergelangan masing-masing. Ia dipertahankan agar bentuk vektor tetap, dan dibandingkan dengan varian `f1-2d` (88 angka, tanpa z).
- Data latih dianggap dominan kanan. Audit memeriksa anggapan ini.
- Definisi ini disalin ke `docs/FEATURE_SPEC.md`. Perubahan apa pun menaikkan versi menjadi `f2`.

### Kontrak klasifikasi

| Butir | Nilai |
| --- | --- |
| Masukan | `features`, bentuk \[1, 131\], float32 |
| Keluaran | `probs`, bentuk \[1, N\], sudah melalui softmax bersuhu |
| Urutan label | Dari `meta.json`, termasuk `_NONE` |
| Backend | WASM dengan `numThreads = 1` |
| Versi atau checksum beda | Galat `MODEL_MISMATCH`, model tidak dijalankan |

### Petunjuk perbaikan jari

- Dari data latih dihitung median dan simpangan median (MAD) sudut tiap sendi per huruf, disimpan di `refs.json`.
- Petunjuk muncul saat pose stabil tetapi salah, atau saat waktu habis.
- Sendi ditandai kalau selisihnya melebihi `max(3 x MAD, 25 derajat)`. Tampilkan maksimal 2 jari dengan selisih terbesar.
- Arah telapak dihitung dari vektor normal `(p5 - p0) x (p17 - p0)`. Kalau bedanya lebih dari 45 derajat (usulan), petunjuk pertama adalah memutar telapak.
- Untuk huruf dua tangan, periksa juga jumlah tangan dan posisi antar pergelangan.
- Petunjuk bersifat perkiraan, jadi ditulis sebagai saran, bukan vonis.

### Anggaran waktu per frame

| Tahap | Anggaran |
| --- | --- |
| Deteksi tangan | di bawah 50 ms |
| Fitur | di bawah 1 ms |
| Klasifikasi | di bawah 5 ms |
| Gambar overlay dan tampilan | di bawah 8 ms |
| Total | di bawah 66 ms, setara 15 fps |

Angka ini target yang diukur di halaman lab. Halaman itu menampilkan titik, label tangan, fps, waktu tiap tahap, delegate, tiga tebakan teratas, dan vektor fitur. Tombol rekamnya menyimpan deretan `FrameResult` (titik saja, tanpa gambar) sebagai data uji.

## 15. Dataset publik dan audit

Dataset publik ada untuk kedua sistem, tetapi tidak satu pun boleh dipakai sebelum lolos audit. Keterangan di bawah diambil dari halaman dataset pada 3 Desember 2026. Isinya belum diunduh.

### Kandidat BISINDO

| Dataset | Isi menurut halamannya | Lisensi | Yang harus diwaspadai |
| --- | --- | --- | --- |
| [BISINDO DATASET](https://data.mendeley.com/datasets/4xnkvr88tk/1), 3 Juli 2026 | A sampai Z, 7 partisipan, jarak 30 sampai 60 cm, mengacu abjad rujukan Kemendikdasmen | CC BY 4.0 | Kamera fisheye 180 derajat, tanpa ID peraga, daerah tidak disebut, bagian berkas tampak kosong saat dicek |
| [BISINDO Alphabet Image Data](https://data.mendeley.com/datasets/ywnjpbcz8m/1), 18 Oktober 2024 | Sukarelawan dengan persetujuan, perangkat dan latar beragam, versi asli dan terkompresi | CC BY 4.0 | Jumlah gambar tidak disebut, tanpa ID peraga |
| [Multimodal BISINDO Corpus](https://data.mendeley.com/datasets/235c78xbmk), versi 2, Desember 2025 | 19.760 gambar, dalam ruang terang dan redup serta luar ruang | Belum dicek | Versi publiknya terbatas |
| [BISINDO Video Dataset](https://data.mendeley.com/datasets/f33k9w86wr/1), Mei 2025 | Peraga penutur asli: abjad, angka, hari, perkenalan, keluarga, cerita | Belum dicek | Cadangan untuk huruf bergerak dan kata |

### Kandidat SIBI

| Dataset | Isi menurut halamannya | Lisensi | Yang harus diwaspadai |
| --- | --- | --- | --- |
| [SIBI Alphabet Image Dataset](https://data.mendeley.com/datasets/xdn2gj38xf/1), 4 Juni 2026 | A sampai Z statis, kamera tetap, latar polos | CC BY 4.0 | Jumlah peraga dan gambar tidak disebut |
| [Labeled Official SIBI Alphabet](https://data.mendeley.com/datasets/yhsgmynccf/1), 22 Mei 2024 | 31.950 gambar: 1.440 latar tunggal, 3.870 latar tunggal beraugmentasi, 7.200 banyak latar, 19.440 banyak latar beraugmentasi | CC BY 4.0 | Banyak gambar turunan, daftar kelas dan peraga tidak disebut |
| [Dataset video SIBI](https://data.mendeley.com/datasets/44pbrbsnkh) dan [artikelnya](https://pmc.ncbi.nlm.nih.gov/articles/PMC12152575) | 3.100 video termasuk 520 abjad, 20 peraga | Versi penuh butuh perjanjian pemakaian data | Versi publik hanya 1 peraga |

Empat halaman dataset gambar abjad bertanda CC BY 4.0 di atas tidak mencantumkan ID peraga. Ini risiko utama untuk pengukuran akurasi.

### Cakupan huruf versi 1

| Sistem | 24 huruf yang dilatih | Ditunda karena bergerak |
| --- | --- | --- |
| SIBI | A B C D E F G H I K L M N O P Q R S T U V W X Y | J dan Z, yang [lazim dikeluarkan dari penelitian huruf statis](https://ojs.udb.ac.id/Senatib/article/download/5327/3457) |
| BISINDO | A B C D E F G H I K L M N O P Q S T U V W X Y Z | J dan R, yang [keduanya butuh gerakan](https://ojs.uajy.ac.id/index.php/jbi/article/view/12013/4269) |

Daftar ini dicocokkan lagi dengan video pelajaran, karena variasi daerah bisa mengubahnya.

### Langkah audit

1. Unduh manual dari halaman resmi. Catat tanggal, versi, dan checksum.
2. Salin teks lisensi dan format sitasi ke `docs/CREDITS.md`.
3. Hitung jumlah per huruf, resolusi, format, berkas rusak, dan duplikat (hash perseptual).
4. Cari identitas peraga dari kolom, nama berkas, atau folder. Kalau tidak ada, kelompokkan menurut sesi atau latar dan biarkan `signer_id` kosong.
5. Pisahkan gambar asli dari hasil augmentasi, lalu tautkan tiap turunan ke aslinya.
6. Jalankan MediaPipe pada 50 gambar per huruf: tingkat deteksi, jumlah tangan, sebaran label tangan.
7. Bandingkan 5 contoh per huruf dengan video pelajaran: bentuk, jumlah tangan, arah.
8. Tulis `ml/reports/data_audit.md` berisi angka, contoh masalah, dan keputusan.

### Gerbang kelulusan per sistem (usulan)

| Syarat | Ambang |
| --- | --- |
| Bisa diunduh, lisensi mengizinkan pemakaian dan karya turunan | Wajib |
| Huruf statis tersedia di dataset | 24 dari 24 |
| Gambar asli per huruf | Minimal 150 |
| Tingkat deteksi MediaPipe per huruf | Minimal 80% |
| Keragaman | Minimal 5 peraga yang bisa dibedakan, atau 2 dataset independen |
| Cocok dengan video pelajaran | Minimal 22 dari 24 huruf. Yang tidak cocok dimatikan di latihan |

| Hasil audit | Keputusan |
| --- | --- |
| SIBI dan BISINDO lolos | Webcam pertama SIBI, BISINDO menyusul |
| Hanya satu lolos | Sistem itu dikerjakan dulu. Yang lain tetap punya materi dan kuis |
| Tidak ada yang lolos | Rekam data sendiri dengan persetujuan tertulis, atau kurangi jumlah huruf dan jelaskan alasannya di web |

### Kredit dan etika data

- CC BY 4.0 mewajibkan atribusi: pembuat, judul, tautan, lisensi, dan keterangan perubahan. Tampilkan di `/tentang` dan README.
- Gambar dataset tidak masuk repo dan tidak ditampilkan di web.
- Dataset yang lisensinya belum jelas tidak dipakai.

## 16. Training, evaluasi, dan ekspor model

Modelnya sengaja kecil: MLP sekitar 26.800 parameter di atas titik tangan, cukup ringan untuk dilatih di Mac mini M2 8 GB. Alurnya ada di diagram 6.3.

### Aturan hemat memori

- Gambar diproses satu per satu, tidak dimuat sekaligus.
- Hasil MediaPipe disimpan sekali ke Parquet. Training hanya membaca angka.
- Tidak memakai Docker saat ekstraksi dan latih.
- Virtual environment terpisah dengan versi yang dikunci di `requirements.txt`.

### Perintah pipeline (usulan)

```text
python -m isyarat_ml.audit    --system sibi   -> ml/reports/data_audit.md
python -m isyarat_ml.extract  --system sibi   -> ml/data/interim/landmarks.parquet
python -m isyarat_ml.features --spec f1       -> ml/data/processed/features.parquet
python -m isyarat_ml.split    --seed 42       -> ml/data/processed/split.json
python -m isyarat_ml.train    --model mlp     -> ml/data/runs/<id>/
python -m isyarat_ml.evaluate --run <id>      -> ml/reports/<id>/
python -m isyarat_ml.export   --run <id>      -> web/public/models/...
python -m isyarat_ml.parity   --run <id>      -> web/tests/fixtures/parity.json
```

### Skema `landmarks.parquet`

| Kolom | Isi |
| --- | --- |
| `sample_id` | Unik |
| `dataset` | ID dan versi dataset |
| `label` | Huruf |
| `signer_id` | Boleh kosong |
| `cluster_id` | Kelompok sesi atau latar |
| `original_id`, `is_augmented` | Tautan gambar turunan ke aslinya |
| `width`, `height` | Ukuran gambar |
| `hands` | 0 sampai 2 tangan: 21 x 3 angka, label, skor |
| `detect_ok` | Berhasil atau gagal dideteksi |

### Pembagian data

1. Per peraga, kalau ID peraga tersedia.
2. Tinggalkan satu dataset: latih di satu sumber, uji di sumber lain.
3. Per kelompok sesi atau latar, kalau dua cara di atas tidak mungkin. Hasilnya diberi catatan bahwa bisa terlalu optimistis.

Pembagian 70/15/15 dilakukan per kelompok, bukan per gambar. Gambar turunan dan duplikat selalu ikut induknya.

### Set uji sendiri dan kelas `_NONE`

- Direkam oleh Yudhis dan 2 sampai 3 orang lain, dengan persetujuan, lewat tombol rekam di `/lab/kamera`.
- 24 huruf x 20 frame x 2 kondisi cahaya = 960 frame per orang.
- Disimpan sebagai titik tangan, bukan gambar, dan tidak di-commit.
- Tidak pernah dipakai untuk melatih atau memilih ambang.
- Kelas `_NONE` berisi tangan santai, perpindahan antar huruf, gestur lain, dan tangan memegang benda. Rekaman untuk latih dipisah dari rekaman untuk uji.

### Augmentasi pada titik (hanya data latih)

| Augmentasi | Nilai awal | Meniru |
| --- | --- | --- |
| Rotasi pada bidang gambar | maksimal 15 derajat ke dua arah | Pergelangan miring |
| Derau Gauss | simpangan 0,02 satuan telapak | Getaran deteksi |
| Buang satu tangan | 5% sampel BISINDO dua tangan | Tangan tertutup |

### Model yang dibandingkan

| Model | Konfigurasi awal | Peran |
| --- | --- | --- |
| kNN | k = 5 | Pembanding paling sederhana |
| Random Forest | 300 pohon | Pembanding kuat tanpa banyak setelan |
| MLP | 131, 128, 64, N dengan ReLU dan dropout 0,2 | Kandidat rilis |

MLP dilatih dengan Adam (laju 0,001, weight decay 0,0001), batch 128, maksimal 200 epoch, berhenti dini setelah 15 epoch tanpa perbaikan, diulang dengan 3 benih acak. Dengan N = 25 ukurannya sekitar 110 KB dalam float32.

### Eksperimen

| Kode | Pertanyaan | Dibandingkan |
| --- | --- | --- |
| E1 | Apakah nilai z membantu? | `f1` dan `f1-2d` |
| E2 | Apakah augmentasi membantu? | Dengan dan tanpa |
| E3 | Apakah latar beragam membantu? (SIBI) | Latih latar tunggal dan banyak latar |
| E4 | Seberapa jauh model bisa digeneralisasi? | Latih satu dataset, uji dataset lain |
| E5 | Model mana yang dirilis? | kNN, Random Forest, MLP |

Tiap hasil dicatat bersama benih acak, checksum data, dan commit kode.

### Metrik dan target rilis (usulan)

```latex
\text{macro-F1} = \frac{1}{N} \sum_{c=1}^{N} \frac{2 P_c R_c}{P_c + R_c}
```

| Metrik | Diukur pada | Target |
| --- | --- | --- |
| Macro-F1 | Data uji yang dikelompokkan | Minimal 0,90 |
| Macro-F1 | Set uji sendiri | Minimal 0,80 |
| Recall per huruf | Set uji sendiri | Minimal 0,70. Di bawah itu huruf dimatikan |
| Salah terima: `_NONE` terbaca sebagai huruf di atas ambang | Rekaman `_NONE` uji | Maksimal 5% |
| Ukuran model | Berkas ONNX | Di bawah 1 MB |
| Waktu klasifikasi | Browser di Mac M2 | Di bawah 5 ms |

Laporan juga memuat confusion matrix, pasangan huruf yang paling sering tertukar, dan angka per kondisi cahaya. Kalau lebih dari 4 huruf harus dimatikan, model tidak dirilis.

### Kalibrasi, ekspor, dan kesetaraan

- Suhu softmax disetel pada data validasi. Ambang dipilih dari 0,60 sampai 0,95: nilai terkecil yang menjaga salah terima di bawah target. Sebelum diukur, pakai 0,8.
- Ekspor dengan `torch.onnx.export` (cek dokumentasi versi terpasang). Softmax dan suhu masuk ke dalam graf.
- Keluaran ONNX Runtime di Python dibandingkan dengan PyTorch, selisih maksimal di bawah 0,00001.
- 20 sampel mentah menjadi data uji bersama. Selisih fitur Python dan TypeScript di bawah 0,00001, selisih peluang Python dan browser di bawah 0,0001. Uji ini jalan di CI.
- MediaPipe versi Python dan web bisa memberi titik yang sedikit berbeda untuk gambar yang sama. Ukur pada 20 gambar dan catat selisihnya.

### Contoh `meta.json`

```json
{
  "modelId": "sibi-static",
  "version": "0.1.0",
  "system": "sibi",
  "featureSpec": "f1",
  "labels": ["A","B","C","D","E","F","G","H","I","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","_NONE"],
  "threshold": 0.8,
  "temperature": 1.0,
  "disabledLabels": [],
  "sha256": "<diisi skrip ekspor>",
  "datasets": ["xdn2gj38xf/1", "yhsgmynccf/1"],
  "metrics": { "macroF1Grouped": null, "macroF1OwnWebcam": null, "farNone": null }
}
```

### Model card dan versi

- Model card berisi tujuan, data dan lisensi, cara pembagian, metrik per huruf, keterbatasan, dan klaim yang tidak boleh dibuat.
- Versi: angka terakhir naik untuk latih ulang dengan label sama, angka tengah kalau daftar label berubah, angka depan kalau spesifikasi fitur berubah.
- Versi sebelumnya tetap disimpan agar bisa dikembalikan.

## 17. Database, auth, dan aturan akses

Database hanya menyimpan data milik pengguna. Materi, kamus, dan model tetap berupa file di repo.

### Cara masuk

| Cara | Status | Alasan |
| --- | --- | --- |
| Tamu | Bawaan | Bisa belajar tanpa akun |
| Google | Usulan utama | Tidak butuh server email sendiri |
| Tautan email | Hanya kalau sudah punya SMTP sendiri | [Server email bawaan Supabase hanya mengirim ke alamat tim proyek](https://supabase.com/docs/guides/auth/auth-smtp), dengan [batas yang sangat kecil](https://supabase.com/docs/guides/platform/rate-limits) (2 email per jam) |

- Sesi memakai `@supabase/ssr`, dan `proxy.ts` menyegarkan token.
- Proteksi di server memakai `getClaims()`. [Hasil `getSession()` tidak dipercaya di server](https://supabase.com/docs/guides/auth/server-side/nextjs).
- Browser memakai publishable key. Secret key hanya ada di server dan tidak pernah berawalan `NEXT_PUBLIC_`.
- Klien OAuth Google dan kunci Supabase dibuat dan diisi sendiri oleh Yudhis. Claude Code cukup menuliskan langkahnya.

### Tabel

Semua `user_id` merujuk ke `auth.users` dengan hapus berantai.

| Tabel | Kolom utama | Catatan |
| --- | --- | --- |
| `profiles` | user\_id, display\_name, preferred\_system, dominant\_hand, timezone, theme, created\_at | Satu baris per akun. Zona waktu bawaan `Asia/Jakarta` |
| `lesson_progress` | user\_id, lesson\_slug, status, best\_score, updated\_at | Status tersimpan hanya `in_progress` atau `passed`. `locked` dan `open` dihitung |
| `sign_marks` | user\_id, sign\_slug, understood\_at | Tombol `Sudah paham` |
| `quiz_attempts` | id, user\_id, lesson\_slug, score, total, passed, created\_at |  |
| `quiz_answers` | id, attempt\_id, user\_id, question\_type, prompt\_key, answer\_value, is\_correct, response\_ms | Isi kolom kunci berupa slug isyarat atau kata ejaan |
| `review_items` | user\_id, sign\_slug, stage, due\_on, done\_at | Tahap 0 sampai 2 |
| `practice_sessions` | id, user\_id, system, lesson\_slug (boleh kosong), model\_id, model\_version, started\_at, ended\_at |  |
| `practice_attempts` | id, session\_id, user\_id, sign\_slug, result, wrong\_count, duration\_ms | Hasil: `correct`, `skipped`, `timeout` |
| `sign_reports` | id, user\_id (boleh kosong), sign\_slug, reason, note, created\_at | Catatan maksimal 500 karakter |
| `consents` | id, user\_id, kind, version, granted\_at, revoked\_at | Fase 5 |
| `landmark_samples` | id, consent\_id, user\_id, system, label, landmarks, created\_at | Fase 5, titik tangan saja |

### Pola aturan akses

```sql
create table public.lesson_progress (
  user_id     uuid not null references auth.users (id) on delete cascade,
  lesson_slug text not null,
  status      text not null check (status in ('in_progress', 'passed')),
  best_score  smallint check (best_score between 0 and 10),
  updated_at  timestamptz not null default now(),
  primary key (user_id, lesson_slug)
);

alter table public.lesson_progress enable row level security;

create policy lesson_progress_read_own
  on public.lesson_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);
```

- RLS dinyalakan pada semua tabel, di migrasi yang sama dengan pembuatan tabelnya.
- Pengguna login hanya boleh membaca barisnya sendiri. Semua penulisan lewat server action memakai klien server berkunci rahasia, dengan `user_id` dari klaim yang sudah diverifikasi. Tanpa ini, skor bisa diisi sembarang langsung dari browser.
- Karena kunci rahasia melewati RLS, setiap kueri server wajib menyaring `user_id` dan punya uji.
- Peran anonim tidak punya akses ke tabel mana pun.
- Cek apakah proyek Supabase yang baru butuh `grant` eksplisit supaya tabel terbaca lewat Data API.
- Indeks: antrean ulang aktif pada `(user_id, due_on)`, riwayat kuis pada `(user_id, created_at)`, percobaan latihan pada `(user_id, sign_slug)`.

### Server action

| Aksi | Masukan | Yang dikerjakan server |
| --- | --- | --- |
| `submitQuiz` | lessonSlug, 10 jawaban | Hitung skor, simpan, ubah progress dan antrean |
| `markSignUnderstood` | signSlug | Simpan tanda |
| `getReviewQueue` | tidak ada | Maksimal 20 yang jatuh tempo menurut zona waktu profil |
| `submitReview` | promptKey, answerValue | Nilai, lalu majukan atau ulang tahapnya |
| `savePracticeSession` | sistem, versi model, lessonSlug (boleh kosong), daftar percobaan | Validasi, simpan, ubah antrean, luluskan pelajaran kalau syarat bagian 12 terpenuhi |
| `mergeGuestProgress` | data tamu | Gabung sekali dengan aturan bagian 12 |
| `reportSign` | signSlug, alasan, catatan | Batasi 5 per jam, simpan |
| `updateProfile` | nama, sistem, tangan dominan, zona waktu, tema | Validasi dan simpan |
| `exportMyData` | tidak ada | Kembalikan JSON semua baris milik pengguna |
| `deleteMyAccount` | teks konfirmasi | Hapus akun lewat API admin, baris ikut terhapus |

Setiap aksi memverifikasi klaim (kecuali `reportSign` untuk tamu), memvalidasi masukan dengan Zod, mengecek slug terhadap daftar konten, tidak pernah menerima `user_id` dari klien, dan mengembalikan hasil bertipe atau kode galat.

```json
{
  "lessonSlug": "sibi-s1-1",
  "answers": [
    { "questionType": "guess_meaning", "promptKey": "sibi-huruf-a", "answerValue": "sibi-huruf-a", "responseMs": 4200 },
    { "questionType": "fingerspell", "promptKey": "BACA", "answerValue": "baca", "responseMs": 9100 }
  ]
}
```

Soal ejaan hanya memengaruhi skor, tidak memasukkan huruf ke antrean ulang. Hasil latihan webcam dihitung di browser sehingga tidak bisa dibuktikan server. Pakai hanya untuk progress pribadi, bukan peringkat atau sertifikat.

## 18. Privasi, keamanan, dan performa

Janji utamanya bisa diuji: tidak ada frame kamera yang dikirim, disimpan, atau dicatat di server.

### Janji ke pengguna

1. Video diproses di perangkat pengguna.
2. Kamera baru menyala setelah pengguna menekan tombol, dan mati saat keluar.
3. Versi 1 tidak merekam atau mengunggah gambar sama sekali.
4. Akun bisa diunduh datanya dan dihapus sendiri.

### Inventaris data

| Data | Disimpan di | Untuk | Sampai kapan |
| --- | --- | --- | --- |
| Frame kamera | Memori browser | Deteksi | Frame berikutnya |
| Titik tangan selama sesi | Memori browser | Klasifikasi dan petunjuk | Sesi berakhir |
| Hasil kuis dan latihan | Supabase atau `localStorage` | Progress | Akun dihapus atau data browser dibersihkan |
| Email dan nama dari Google | Supabase Auth | Login | Akun dihapus |
| Laporan isyarat | Supabase | Perbaikan konten | 12 bulan (usulan) |
| Titik tangan sumbangan, Fase 5 | Supabase | Perbaikan model | Persetujuan dicabut |
| Log akses | Vercel dan Supabase | Operasional | Mengikuti kebijakan layanan |

Pemutar YouTube membuat data pengunjung sampai ke Google. Jelaskan ini di `/privasi`, dan muat pemutar baru ketika pengguna menekan gambar pratinjau. Sebelum rilis publik, baca UU 27/2022 tentang Pelindungan Data Pribadi, terutama soal persetujuan, data anak, dan hak hapus. Bagian ini bukan nasihat hukum.

### Cara membuktikan privasi

- Uji end-to-end mencatat semua permintaan jaringan selama sesi dan gagal kalau ada unggahan bertipe gambar atau video, atau badan permintaan yang besar.
- `connect-src` pada CSP membatasi ke mana data bisa dikirim.
- Tidak ada skrip analitik pihak ketiga di halaman latihan.

### Header keamanan

| Header | Nilai | Alasan |
| --- | --- | --- |
| `Permissions-Policy` | `camera=(self), microphone=()` | Kamera hanya untuk situs sendiri |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | [YouTube bisa gagal dengan galat 153 kalau referrer ditahan](https://til.simonwillison.net/youtube/fixing-153-embed) |
| `X-Content-Type-Options` | `nosniff` | Mencegah tebakan tipe berkas |
| `Content-Security-Policy` | Draf di bawah | Mulai dalam mode report-only |

```text
default-src 'self';
script-src  'self' 'wasm-unsafe-eval' https://www.youtube.com  (+ nonce atau hash untuk skrip Next.js);
frame-src   https://www.youtube-nocookie.com;
img-src     'self' data: https://i.ytimg.com;
connect-src 'self' https://<proyek>.supabase.co;
worker-src  'self' blob:;
frame-ancestors 'none';
```

- Nonce membuat halaman dirender dinamis. Putuskan cara yang dipakai di tiket F1-10 setelah diuji.
- Header `Cross-Origin-Opener-Policy` dan `Cross-Origin-Embedder-Policy` tidak dipakai di versi 1, karena bisa memblokir pemutar YouTube dan hanya dibutuhkan untuk banyak thread.

### Variabel lingkungan

| Nama | Sifat |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Publik |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publik |
| `SUPABASE_SECRET_KEY` | Rahasia, hanya server |
| `NEXT_PUBLIC_SITE_URL` | Publik, dipakai untuk pengalihan login |

`.env.example` berisi nama saja, tanpa nilai.

### Pengamanan lain

- Semua masukan divalidasi di server.
- Pengalihan setelah login hanya ke path di situs sendiri.
- Teks laporan ditampilkan sebagai teks biasa, bukan HTML.
- Dependensi dikunci lewat lockfile dan diperiksa di CI.
- Berkas model diverifikasi checksum sebelum dijalankan.

### Anggaran performa

| Ukuran | Target |
| --- | --- |
| LCP halaman materi pada koneksi cepat | Di bawah 2,5 detik |
| JavaScript halaman non-latihan | Di bawah 200 KB (gzip) |
| Siap latihan pada kunjungan kedua | Di bawah 3 detik |
| Laju deteksi di Mac M2 | Minimal 15 fps |
| Deteksi per frame | Di bawah 50 ms |
| Klasifikasi | Di bawah 5 ms |
| Umpan balik setelah pose stabil | Di bawah 300 ms |
| Memori selama sesi 10 menit | Tidak terus naik |

Hitungan transfer: kalau kunjungan pertama ke halaman latihan mengunduh 30 MB (anggapan, belum diukur), kuota 100 GB habis pada sekitar 3.300 kunjungan pertama dalam sebulan. Cache `immutable` membuat kunjungan ulang jauh lebih ringan.

## 19. Testing dan QA

Semua logika yang menentukan benar atau salah bisa diuji tanpa kamera, memakai rekaman titik tangan.

### Lapisan uji

| Lapisan | Alat | Cakupan | Kapan jalan |
| --- | --- | --- | --- |
| Unit | Vitest | Fitur, perataan, mesin status, penilaian, jadwal ulang | Tiap commit |
| Komponen | Testing Library | Kuis, pemutar, panel galat | Tiap commit |
| Putar ulang | Vitest dan data rekaman | Sesi penuh tanpa kamera | Tiap commit |
| End-to-end | Playwright | Alur utama | Tiap pull request |
| Database | Skrip uji aturan akses | Dua akun | Tiap perubahan migrasi |
| Model | pytest | Kebocoran data, fitur, kesetaraan | Tiap perubahan pipeline |
| Manual | Daftar periksa | Perangkat nyata | Sebelum rilis |

### Kasus unit wajib

| Kasus | Harapan |
| --- | --- |
| Tangan kiri tunggal | Fiturnya sama dengan versi cermin tangan kanan |
| Telapak terlalu kecil | Tangan diabaikan |
| Dua tangan berlabel sama | Slot terisi menurut skor |
| Kedipan 100 ms saat menahan | Hitungan tidak diulang |
| Putus 200 ms saat menahan | Hitungan diulang |
| Pose stabil tetapi salah | Kejadian salah muncul sekali |
| Ulangan benar tiga kali | Jadwal besok, 3 hari, 7 hari, lalu selesai |
| Salah di tahap 2 | Kembali ke tahap 0, jatuh tempo besok |
| Pembuat soal dengan benih sama | Soal identik, pilihan tidak kembar |
| Skor 8 dan skor 7 | Lulus dan tidak lulus |
| Konten terbit tanpa waktu potong | Build gagal |

### Skenario end-to-end

1. Tamu: beranda, pelajaran, kuis, hasil, muat ulang, progress masih ada.
2. Login dengan akun uji (penyedia email dan sandi hanya dinyalakan di proyek dev): data tamu tergabung satu kali.
3. Kamus: cari, saring, buka detail, lapor.
4. Latihan dengan kamera palsu Chromium: `--use-fake-ui-for-media-stream`, `--use-fake-device-for-media-stream`, `--use-file-for-fake-video-capture` (cek format yang didukung versi terpasang).
5. Izin ditolak: panduan tampil dan mode tanpa kamera tetap jalan.
6. Privasi: tidak ada unggahan frame selama sesi.

### Uji aturan akses dan model

- Akun A tidak bisa membaca baris akun B, dan peran anonim tidak bisa membaca apa pun.
- Pengguna login tidak bisa menulis langsung ke `quiz_attempts`.
- Hapus akun menghapus semua barisnya.
- Tidak ada sampel atau kelompok yang muncul di dua pembagian data.
- Fitur Python sama dengan TypeScript, dan keluaran ONNX Python sama dengan browser.

### Matriks uji manual

| Sumbu | Nilai yang dicoba |
| --- | --- |
| Browser | Chrome, Edge, Firefox, Safari versi terbaru |
| Perangkat | Mac mini M2 dengan webcam tambahan, satu laptop Windows |
| Cahaya | Terang, redup, membelakangi jendela |
| Latar | Polos, ramai |
| Jarak | 40 cm, 70 cm, 1 m |
| Tangan dominan | Kanan, kiri |
| Gangguan | Dua tangan bertumpuk, lengan baju mirip latar, kamera dipakai aplikasi lain, izin dicabut di tengah sesi |

### Aksesibilitas dan uji pengguna

- Pemeriksaan axe di CI untuk halaman utama, target Lighthouse aksesibilitas minimal 95.
- Uji keyboard penuh dan VoiceOver pada alur kuis.
- 3 sampai 5 penguji, termasuk peninjau Tuli kalau ada. Tugasnya: temukan pelajaran, selesaikan kuis, coba latihan. Catat waktu dan titik bingung. Hargai waktu peninjau dengan imbalan yang pantas.

### Definisi selesai untuk tiap tiket

- Kriteria terima terpenuhi.
- Uji lama dan baru lulus, pemeriksaan tipe dan lint bersih.
- Keadaan memuat, kosong, dan galat sudah ada.
- Bisa dipakai dengan keyboard.
- Dokumen di `docs/` diperbarui kalau ada keputusan.
- Tidak ada angka, sumber, atau konten karangan.

## 20. Deployment dan operasional

Hosting memakai Vercel dan Supabase paket gratis. Keduanya punya batas yang harus masuk rencana.

### Lingkungan

| Lingkungan | Web | Database | Untuk |
| --- | --- | --- | --- |
| Lokal | Server development di Mac | Proyek Supabase dev di cloud (Docker lokal dihindari pada RAM 8 GB) | Pengembangan |
| Preview | Vercel per pull request | Proyek dev | Tinjauan |
| Produksi | Vercel dari branch `main` | Proyek prod | Publik |

### Batas paket gratis

| Layanan | Batas | Dampak dan cara menanganinya |
| --- | --- | --- |
| Supabase Free | [2 proyek aktif, dijeda setelah 1 minggu tidak aktif, database 500 MB, 50.000 pengguna aktif bulanan, egress 5 GB, tanpa backup otomatis](https://supabase.com/pricing) | Materi dan mode tamu tetap jalan saat database dijeda. Ekspor data manual berkala. Kalau slot proyek penuh, dev dan prod berbagi satu proyek untuk sementara |
| Vercel Hobby | 100 GB transfer per bulan, hanya non-komersial | Kalau web mulai menghasilkan uang, pindah paket |

### Yang harus disiapkan Yudhis sendiri

- Akun dan proyek Supabase dan Vercel, serta klien OAuth Google.
- Mengisi variabel lingkungan di Vercel dan `.env.local`.
- Mengunduh dataset dan menyetujui syaratnya.
- Webcam untuk Fase 4: Mac mini tidak punya kamera bawaan, jadi perlu webcam USB atau iPhone lewat Continuity Camera.
- Nama proyek dan domain, kalau mau.

### Pemeriksaan otomatis (GitHub Actions)

1. Pasang dependensi dari lockfile.
2. Lint dan pemeriksaan tipe.
3. Validasi konten.
4. Uji unit dan putar ulang.
5. Build.
6. End-to-end di Chromium.
7. pytest, kalau folder `ml/` berubah.

### Daftar periksa rilis

- Gerbang fase lulus dan dicatat di `docs/GATES.md`.
- Migrasi sudah diterapkan ke produksi.
- Alamat pengalihan login benar.
- Header sudah diuji, tidak ada pelanggaran CSP di konsol.
- Semua video terbit lolos pemeriksaan.
- Kredit dan lisensi tampil.
- Kamera diuji langsung di alamat produksi.

### Operasional

| Ritme | Pekerjaan |
| --- | --- |
| Mingguan | Jadwal otomatis menjalankan `check-videos`; video rusak dicatat sebagai issue |
| Bulanan | Cek pemakaian Vercel dan Supabase, ekspor data |
| Saat ada laporan | Tinjau isyarat yang dilaporkan, perbaiki lewat pull request |
| Setelah rilis model | Lihat huruf yang paling sering salah dari data latihan secara gabungan |

### Cara kembali ke versi lama

- Web: aktifkan lagi deployment sebelumnya di Vercel.
- Model: ubah versi aktif di satu berkas konfigurasi.
- Database: migrasi hanya maju. Perbaikan dibuat sebagai migrasi baru.

## 21. Rencana kerja per fase

Ada enam fase dan 56 tiket. Fase berikutnya tidak dimulai kalau gerbang fase sebelumnya gagal.

&#91;embedded content: peta fase dan gerbang\]

Ukuran bersifat relatif: S kecil, M sedang, L besar dan sebaiknya dipecah lagi saat dikerjakan. Lama pengerjaan sengaja tidak ditebak.

### Fase 0: konten dan data

| ID | Tiket | Ukuran | Selesai kalau |
| --- | --- | --- | --- |
| F0-01 | Buat repo, folder, `docs/`, dan `CLAUDE.md` | S | Struktur bagian 8 ada, brief tersalin |
| F0-02 | Jawab pertanyaan terbuka di bagian 3 | S | Tercatat di `DECISIONS.md` |
| F0-03 | Skema konten dan `validate-content` | M | Contoh benar lolos, contoh rusak gagal |
| F0-04 | Tonton video B1, isi waktu potong, jumlah tangan, dan gerak | M | 26 huruf terisi, yang meragukan ditandai |
| F0-05 | Skrip `check-videos` | S | Video mati atau terkunci terlapor |
| F0-06 | Unduh kandidat dataset, catat lisensi dan checksum | M | `CREDITS.md` terisi |
| F0-07 | Audit dataset | L | `data_audit.md` berisi keputusan |
| F0-08 | Cari peninjau Tuli atau pengajar isyarat | S | Ada orangnya, atau tercatat belum ada |

Gerbang G0: 26 entri B1 punya waktu potong, dan audit memutuskan sistem webcam pertama atau rencana cadangan.

### Fase 1: materi

| ID | Tiket | Ukuran | Selesai kalau |
| --- | --- | --- | --- |
| F1-01 | Siapkan Next.js, TypeScript, lint, uji, CI | M | CI hijau, versi tercatat |
| F1-02 | Token desain, tata letak, navigasi | M | Mode terang dan gelap, bisa dengan keyboard |
| F1-03 | Pemuat konten statis | S | Konten rusak menggagalkan build |
| F1-04 | Komponen `SignPlayer` | L | Potongan, ulang, kecepatan, dan galat berjalan |
| F1-05 | Halaman sistem dan daftar modul | M | Status terkunci dan segera hadir benar |
| F1-06 | Halaman pelajaran | M | Memenuhi bagian 9 |
| F1-07 | Progress tamu | S | Bertahan setelah muat ulang |
| F1-08 | Supabase, login Google, `proxy.ts`, profil | M | Masuk dan keluar berjalan |
| F1-09 | Halaman tentang, privasi, kredit | S | Semua sumber tercantum |
| F1-10 | Header keamanan dan deploy pertama | M | Video tertanam tanpa galat 153, CSP report-only |
| F1-11 | Isi modul B2 sampai B4 | L | Semua potongan terverifikasi |

Gerbang G1: orang baru menemukan pelajaran dan menamatkan B1 huruf A sampai E dalam uji 5 menit, axe tanpa temuan serius, dan web sudah online.

### Fase 2: kuis dan progress

| ID | Tiket | Ukuran | Selesai kalau |
| --- | --- | --- | --- |
| F2-01 | Pembuat soal berbenih | M | Kasus unit lulus |
| F2-02 | Tampilan tiga jenis soal | L | Bisa diselesaikan dengan keyboard |
| F2-03 | Penilaian dan halaman hasil | M | Batas lulus 8 benar |
| F2-04 | Tabel, aturan akses, server action | L | Migrasi bersih dari nol |
| F2-05 | Jadwal ulang dan halaman `/ulang` | M | Lulus uji dengan tanggal dipalsukan |
| F2-06 | Halaman progress | M | Angka cocok dengan data uji |
| F2-07 | Penggabungan data tamu | S | Tergabung satu kali saja |
| F2-08 | Unduh data dan hapus akun | S | Tidak ada baris tersisa |
| F2-09 | Uji aturan akses | M | Dua akun terpisah penuh |

Gerbang G2: skor dihitung server, dua akun tidak saling melihat, jadwal ulang lulus uji. Di titik ini web sudah layak dipamerkan.

### Fase 3: kamus dan SIBI

| ID | Tiket | Ukuran | Selesai kalau |
| --- | --- | --- | --- |
| F3-01 | Indeks dan pencarian | M | Urutan hasil sesuai bagian 12 |
| F3-02 | Halaman kamus dan saringan | M | Saringan tersimpan di alamat |
| F3-03 | Detail dan perbandingan dua sistem | M | Pasangan tampil berdampingan |
| F3-04 | Lapor isyarat | S | Tersimpan dan dibatasi |
| F3-05 | Konten SIBI S1 sampai S3 | L | Semua entri bersumber |
| F3-06 | SEO dasar dan gambar pratinjau | S | Pratinjau tautan tampil |

Gerbang G3: hasil pencarian muncul di bawah 200 ms, dan setiap entri punya sumber serta status tinjauan.

### Fase 4: latihan webcam

| ID | Tiket | Ukuran | Selesai kalau |
| --- | --- | --- | --- |
| F4-01 | Percobaan terbatas: thread utama atau worker, ukuran unduhan, fps | M | Keputusan tercatat dengan angka |
| F4-02 | `CameraController` dan semua kode galat | M | Tiap galat bisa dipicu dan tampil benar |
| F4-03 | Halaman lab, uji label tangan, tombol rekam | M | `HANDEDNESS_SWAP` diputuskan |
| F4-04 | `FeatureExtractor` TypeScript dan uji | M | Kasus unit lulus |
| F4-05 | Ekstraksi dan fitur Python | L | Uji kesetaraan lulus |
| F4-06 | Pembagian data, model pembanding, MLP, laporan | L | Eksperimen E1 sampai E5 tercatat |
| F4-07 | Rekam set uji sendiri dengan persetujuan | M | 24 huruf, 2 kondisi cahaya |
| F4-08 | Ekspor ONNX, `meta.json`, model card | M | Checksum cocok |
| F4-09 | Classifier dan smoother di web | M | Peluang sama dengan Python |
| F4-10 | `SessionMachine` dan tampilan sesi | L | Semua status bagian 13 tercakup uji |
| F4-11 | `FingerCoach` | M | Petunjuk masuk akal di 5 huruf yang sering tertukar |
| F4-12 | Simpan hasil, ringkasan, antrean ulang | S | Muncul di progress |
| F4-13 | End-to-end kamera palsu dan putar ulang | M | Jalan di CI |
| F4-14 | Matriks uji manual | M | Hasil tercatat |
| F4-15 | Model sistem kedua dan uji tangan bertumpuk | L | Target bagian 16 untuk sistem itu |

Gerbang G4 (sistem pertama): target bagian 16 tercapai, minimal 15 fps di Mac M2, uji privasi jaringan lulus, dan 3 penguji menyelesaikan sesi. F4-15 dikerjakan setelah gerbang ini.

### Fase 5: poles dan portofolio

| ID | Tiket | Ukuran | Selesai kalau |
| --- | --- | --- | --- |
| F5-01 | Modul B5 sampai B9, S4 dan S5 | L | Video dan sumber lengkap |
| F5-02 | Audit aksesibilitas | M | Temuan serius nol |
| F5-03 | Optimasi performa | M | Anggaran bagian 18 tercapai |
| F5-04 | Sumbangan titik tangan dengan persetujuan (opsional) | L | Bisa ditarik kembali |
| F5-05 | Huruf bergerak dengan 1D CNN atau GRU (opsional) | L | Dievaluasi terpisah |
| F5-06 | Studi kasus, video demo, README | M | Memenuhi bagian 23 |
| F5-07 | Uji pengguna dan perbaikan | M | Temuan utama ditangani |

Gerbang G5: daftar bukti di bagian 23 lengkap dan tidak ada klaim tanpa data.

### Kalau waktu sempit

Fase 0 sampai 2 adalah inti. Fase 3 dan 4 menambah nilai portofolio paling besar. Tiket opsional di Fase 5 boleh dibuang tanpa merusak produk.

## 22. Risiko dan rencana cadangan

Risiko terbesar ada di data, bukan di kode web. Karena itu audit dataset ditaruh di Fase 0.

| Risiko | Tanda awal | Pencegahan | Cadangan |
| --- | --- | --- | --- |
| Dataset tidak bisa diunduh atau lisensinya tidak jelas | Bagian berkas kosong | Cek di F0-06 sebelum menulis kode model | Dataset lain, atau rekam sendiri |
| Tanpa ID peraga, akurasi tampak tinggi palsu | Data uji jauh lebih bagus daripada set sendiri | Bagi per kelompok, buat set uji sendiri | Laporkan apa adanya, tambah data |
| Gambar dataset beda dari webcam pengguna (latar polos, lensa fisheye) | Skor set sendiri rendah | Campur sumber, augmentasi | Rekam tambahan dengan persetujuan |
| Dua tangan saling menutup (BISINDO) | Deteksi dua tangan sering gagal | Ukur saat audit | Dahulukan SIBI, matikan huruf bermasalah |
| Variasi daerah dataset beda dari video pelajaran | Langkah audit ke-7 gagal | Cocokkan per huruf | Matikan huruf atau ganti video |
| MediaPipe bermasalah di worker | Galat saat percobaan | Percobaan dibatasi waktu | Tetap di thread utama, turunkan laju deteksi |
| RAM 8 GB habis | Mac melambat saat ekstraksi | Proses satu per satu | Pakai sebagian data dulu |
| Tidak ada webcam di Mac mini | Fase 4 tidak bisa mulai | Siapkan sebelum F4-01 | iPhone lewat Continuity Camera |
| Video YouTube dihapus atau tidak boleh ditanam | `check-videos` gagal | Simpan sumber cadangan per isyarat | Ganti video atau tandai segera hadir |
| Konten keliru karena belum ada peninjau Tuli | Laporan pengguna | Status tinjauan selalu tampil | Tarik pelajaran yang diragukan |
| Lingkup melebar | Ide baru masuk di tengah fase | Gerbang fase | Pindahkan ke daftar nanti |
| Supabase dijeda | Login gagal | Mode tamu dan konten statis | Aktifkan lagi dari dashboard |
| Unduhan awal berat | Latihan lama siapnya | Cache dan bilah progres | Muat lebih hemat setelah diukur |
| Safari berperilaku beda | Uji manual gagal | Masukkan ke matriks uji | Umumkan browser yang didukung |

## 23. Portofolio dan studi kasus

Nilai portofolionya ada pada keputusan yang bisa dijelaskan dan angka yang bisa diulang, bukan pada klaim akurasi yang besar.

### Susunan README

1. Satu kalimat tentang proyek dan tautan demo.
2. Cuplikan video pendek.
3. Daftar fitur.
4. Diagram arsitektur.
5. Cara menjalankan di lokal.
6. Pipeline model dan cara mengulang hasilnya.
7. Metrik dan keterbatasan.
8. Kredit data, video, dan lisensi.

### Kerangka studi kasus (`/studi-kasus`)

| Bagian | Pertanyaan yang dijawab |
| --- | --- |
| Masalah | Siapa yang ingin belajar dan apa hambatannya |
| Batasan | Apa yang sengaja tidak dikerjakan |
| Keputusan | Kenapa dua sistem, kenapa diproses di browser, kenapa titik tangan |
| Data | Hasil audit, apa yang ditolak dan alasannya |
| Model | Eksperimen E1 sampai E5 |
| Hasil | Metrik, confusion matrix, kecepatan |
| Yang gagal | Masalah nyata dan perbaikannya |
| Berikutnya | Huruf bergerak, kata, peninjauan komunitas |

### Naskah video demo sekitar 75 detik

| Detik | Yang ditampilkan |
| --- | --- |
| 0 sampai 10 | Masalah dan nama proyek |
| 10 sampai 25 | Pelajaran: potongan video, putar pelan, ulang |
| 25 sampai 35 | Kuis dan antrean ulang |
| 35 sampai 60 | Latihan webcam: salah, petunjuk, lalu benar |
| 60 sampai 68 | Tab jaringan: tidak ada unggahan frame |
| 68 sampai 75 | Hasil, keterbatasan, tautan |

Video memakai teks sehingga bisa diikuti tanpa suara. Minta izin siapa pun yang tampil.

### Bukti yang disertakan

- Confusion matrix dan tabel eksperimen.
- Laju frame dan waktu per tahap, dengan nama perangkatnya.
- Hasil uji kesetaraan Python dan browser.
- Skor Lighthouse beserta tanggal pengukuran.
- Catatan peninjauan isyarat: siapa, kapan, apa yang diubah.

### Klaim yang tidak boleh dibuat

- Menyebutnya penerjemah bahasa isyarat.
- Menulis angka akurasi tanpa cara ujinya.
- Menulis sudah disetujui komunitas Tuli kalau belum.
- Menganggap satu video mewakili semua variasi daerah.

### Pertanyaan wawancara yang harus bisa dijawab

1. Kenapa memakai titik tangan, bukan gambar mentah?
2. Kenapa model dijalankan di browser?
3. Bagaimana mencegah kebocoran data saat membaginya?
4. Apa bedanya skor data uji dan skor set webcam sendiri?
5. Bagaimana memastikan Python dan TypeScript menghitung hal yang sama?
6. Kenapa penulisan data lewat server padahal sudah ada aturan akses per baris?
7. Apa yang akan diubah kalau proyek diulang?

## 24. CLAUDE.md dan prompt siap tempel

Salin dokumen ini ke `docs/BRIEF.md`, tempel blok pertama sebagai `CLAUDE.md`, lalu mulai dengan prompt pembuka.

### Isi `CLAUDE.md`

```markdown
# CLAUDE.md: Web Belajar Bahasa Isyarat

## Tentang proyek
Web belajar BISINDO dan SIBI: materi video, kuis, kamus, progress, dan latihan
huruf lewat webcam. Tujuan: belajar dan portofolio.
Spesifikasi lengkap ada di docs/BRIEF.md. Keputusan baru dicatat di docs/DECISIONS.md.

## Cara bekerja
- Ngobrol dalam bahasa Indonesia santai. Kode, nama berkas, dan commit dalam
  bahasa Inggris. Teks antarmuka bahasa Indonesia.
- Kalau ada yang ambigu, tanya dulu sebelum membuat berkas kode.
- Sebelum tiket: sebutkan rencana singkat dan berkas yang disentuh, tunggu oke.
- Sesudah tiket: ringkas perubahan, cara menguji, dan hasil uji yang benar-benar
  dijalankan.

## Aturan yang tidak boleh dilanggar
1. Frame kamera tidak pernah dikirim, disimpan, atau dicatat di server.
2. Jangan mengarang bentuk isyarat, arti, sumber, lisensi, atau angka metrik.
3. Jangan menampilkan data palsu seolah fitur sudah jadi.
4. Rahasia hanya di variabel lingkungan. Jangan minta nilai kunci ditulis di chat.
5. Cek dokumentasi resmi versi yang terpasang sebelum memakai sebuah API.
6. Setiap dependensi baru harus disertai alasan.
7. Jangan lanjut fase kalau gerbang fase belum lolos.

## Stack
Next.js 16 (App Router), TypeScript strict, Tailwind, Zod, Supabase
(@supabase/ssr), @mediapipe/tasks-vision, onnxruntime-web.
Pipeline model: Python, MediaPipe, scikit-learn, PyTorch, ONNX.

## Struktur
web/  ml/  content/  supabase/  scripts/  docs/   (lihat bagian 8 brief)

## Perintah
Diisi setelah tiket F1-01 selesai.

## Konvensi
- Logika inti berupa fungsi murni tanpa React atau DOM.
- Semua ambang ada di features/practice/config.ts.
- Conventional commits.
- Definisi selesai: bagian 19 brief.

## Mesin
Mac mini M2, RAM 8 GB. Hindari Docker lokal dan proses yang boros memori.
```

### Prompt pembuka

```text
Baca docs/BRIEF.md dan CLAUDE.md sampai habis. Jangan menulis kode dulu.
1. Ringkas proyek ini dalam 10 baris.
2. Sebutkan bagian yang menurutmu ambigu, bertentangan, atau berisiko, lalu tanyakan.
3. Cek versi yang terpasang di mesin ini (Node, Python, git) dan sebutkan yang kurang.
4. Usulkan rencana Fase 0 per tiket.
Tunggu persetujuanku sebelum membuat berkas.
```

### Mengerjakan Fase 0

```text
Kerjakan Fase 0 sesuai bagian 21, satu tiket per giliran, mulai F0-01.
Untuk tiket yang butuh tanganku (menonton video, mengunduh dataset), tulis langkah
yang harus kulakukan dan format hasil yang kamu butuhkan.
```

### Memulai satu tiket

```text
Mulai tiket <ID>. Baca bagian brief yang terkait. Sebutkan rencana, berkas yang
akan disentuh, risiko, dan cara mengujinya. Tunggu "oke" dariku.
```

### Memeriksa gerbang

```text
Periksa gerbang <G>. Untuk tiap syarat, jalankan ujinya, tunjukkan hasil aslinya,
lalu tandai lolos atau gagal. Untuk syarat yang butuh uji manual, beri langkahnya.
Catat di docs/GATES.md hanya yang sudah terbukti.
```

### Percobaan kamera

```text
Kerjakan F4-01 sebagai percobaan terbatas. Bandingkan Hand Landmarker di thread
utama dan di worker pada Mac ini. Ukur fps, waktu deteksi, dan ukuran unduhan.
Tulis hasil dan rekomendasi di docs/DECISIONS.md. Jangan membangun fitur lain.
```

### Melatih model

```text
Kerjakan F4-05 dan F4-06 mengikuti bagian 14 sampai 16. Hemat memori (RAM 8 GB).
Sebelum melatih, tunjukkan cara pembagian data dan bukti tidak ada kebocoran.
Laporkan angka apa adanya, termasuk huruf yang gagal.
```

### Meninjau keamanan dan privasi

```text
Tinjau repo terhadap bagian 17 dan 18: aturan akses, pemakaian secret key,
validasi masukan, header, dan jalur apa pun yang bisa mengirim frame kamera.
Urutkan temuan dari yang paling berbahaya. Jangan memperbaiki sebelum kusetujui.
```

### Mencari akar masalah

```text
Ada masalah: <gejala, langkah mengulang, pesan galat, browser>.
Cari akar masalahnya dengan bukti dulu, jelaskan, lalu usulkan perbaikan terkecil
beserta uji yang mencegahnya muncul lagi.
```

### Menyusun studi kasus

```text
Susun draf studi kasus mengikuti bagian 23, hanya memakai angka dari ml/reports
dan catatan di docs/. Bagian yang belum punya data ditandai belum diukur.
```

## 25. Lampiran

### Dokumen proyek

- [Roadmap dan Materi Web Belajar Bahasa Isyarat](https://claude.ai/artifact/VvPK4Z6xwoa1fm8uAB8B2Z)
- [Flowchart di Whiteboard](https://claude.ai/artifact/Hq5jAkkV66XCbg9KfKCUNW)

### Dokumentasi resmi yang dibuka saat membangun

| Topik | Tautan |
| --- | --- |
| Next.js 16 | [Panduan upgrade versi 16](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| Supabase dan Next.js | [Auth sisi server](https://supabase.com/docs/guides/auth/server-side/nextjs) |
| Hand Landmarker web | [Panduan web](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker/web_js) |
| MediaPipe Python | [Penyiapan](https://developers.google.com/edge/mediapipe/solutions/setup_python) |
| ONNX Runtime Web | [Pengaturan lingkungan](https://onnxruntime.ai/docs/tutorials/web/env-flags-and-session-options.html) |
| Vercel | [Aturan pemakaian wajar](https://vercel.com/docs/limits/fair-use-guidelines) |
| Supabase | [Harga dan batas](https://supabase.com/pricing) |

### Sumber materi

- [Kamus SIBI](https://pmpk.kemdikbud.go.id/sibi/)
- [Pusbisindo](https://www.pusbisindo.org/)
- Video pelajaran awal tercantum per modul di bagian 11.

### Daftar istilah

| Istilah | Arti |
| --- | --- |
| BISINDO | Bahasa Isyarat Indonesia, tumbuh di komunitas Tuli dan punya variasi daerah |
| SIBI | Sistem Isyarat Bahasa Indonesia, mengikuti susunan bahasa Indonesia |
| Tuli | Dengan huruf T besar, dipakai sebagai identitas budaya dan bahasa |
| Ejaan jari | Mengeja kata huruf demi huruf dengan tangan |
| Landmark | Titik kunci tangan yang dikenali model |
| Handedness | Perkiraan apakah sebuah tangan kiri atau kanan |
| Delegate | Mesin hitung yang dipakai MediaPipe, GPU atau CPU |
| ONNX | Format berkas model yang bisa dijalankan di Python dan browser |
| MLP | Jaringan saraf kecil berlapis penuh |
| Macro-F1 | Rata-rata nilai F1 semua kelas dengan bobot sama |
| Salah terima | Pose yang bukan huruf tetapi dibaca sebagai huruf |
| Kebocoran data | Data uji yang secara tidak sengaja mirip atau sama dengan data latih |
| Uji kesetaraan | Memastikan dua implementasi menghasilkan angka yang sama |
| RLS | Aturan akses per baris di database |
| Jadwal ulang | Mengulang materi dengan jarak waktu yang makin panjang |
| MAD | Simpangan median, ukuran sebaran yang tahan terhadap data ekstrem |
| LCP | Waktu sampai elemen terbesar halaman tampil |
| Spike | Percobaan singkat untuk menjawab satu pertanyaan teknis |
