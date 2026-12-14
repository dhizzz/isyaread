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
7. Jangan lanjut fase kalau gerbang fase belum lolos, kecuali Yudhis menyetujui
   pengecualian yang tercatat di docs/DECISIONS.md (D18).

## Stack
Next.js 16 (App Router), TypeScript strict, Tailwind, Zod, Supabase
(@supabase/ssr), @mediapipe/tasks-vision, onnxruntime-web.
Pipeline model: Python, MediaPipe, scikit-learn, PyTorch, ONNX.

## Struktur
web/  ml/  content/  supabase/  scripts/  docs/   (lihat bagian 8 brief)

## Perintah
pnpm install            pasang dependensi
pnpm validate:content   validasi isi content/ (gagal dengan nama berkas dan field)
pnpm test               uji Vitest, semua project (--project scripts|web untuk satu)
pnpm typecheck          cek tipe akar dan web (web: next typegen lalu tsc)
pnpm lint               ESLint akar (scripts/, content/) dan web/
pnpm dev                server dev web di http://localhost:3000
                        lab kamera (hanya di dev): http://localhost:3000/lab/kamera
pnpm build              build produksi web (validasi konten dulu; konten rusak menggagalkan build)
pnpm e2e                Playwright di build produksi (jalankan pnpm build dulu; sekali: pnpm --filter @isyaread/web exec playwright install chromium)
pnpm check:videos       cek video YouTube di content/ (exit 1 rusak, 2 tidak bisa dicek; --id <ID> untuk kandidat)
pnpm mark:cuts          alat penanda waktu potong di http://127.0.0.1:8787 (video ditanam, tidak diunduh)
pnpm import:cuts <csv> --video <ID>   masukkan CSV hasil penanda ke content/, divalidasi dulu (--dry-run)
                        isyarat baru (kata, angka, frasa): tambah --create --type word|number|phrase --category <slug>

Pipeline Python, dijalankan dari ml/:
uv venv --managed-python                buat lingkungan Python 3.12 (sekali)
uv pip sync requirements.txt            pasang atau samakan paket dengan lock, termasuk isyarat_ml
uv pip compile requirements.in --universal --python-version 3.12 -o requirements.txt
                                        kunci ulang setelah dependensi di pyproject.toml berubah
.venv/bin/python -m isyarat_ml.assets   unduh model Hand Landmarker, SHA-256 dicek
.venv/bin/python -m isyarat_ml.audit --system sibi|bisindo
                                        audit dataset di data/raw/ -> reports/audit/<sistem>.md
.venv/bin/python -m isyarat_ml.handedness --hand right|left
                                        cek label tangan MediaPipe lewat webcam (gambar tidak disimpan)
.venv/bin/pytest                        uji Python

Dokumentasi Next.js yang cocok dengan versi terpasang ada di web/node_modules/next/dist/docs/.

## Konvensi
- Logika inti berupa fungsi murni tanpa React atau DOM.
- Semua ambang ada di features/practice/config.ts.
- Conventional commits.
- Definisi selesai: bagian 19 brief.

## Mesin
Mac mini M2, RAM 8 GB. Hindari Docker lokal dan proses yang boros memori.
