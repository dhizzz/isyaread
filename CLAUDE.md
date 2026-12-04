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
