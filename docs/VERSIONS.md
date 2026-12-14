# Versi

Versi dikunci saat paket pertama kali dipasang (D9). Paket Node dipasang dengan versi persis, tanpa `^`, dan dikunci di `pnpm-lock.yaml`.

## Perangkat

Dicatat 2026-12-04.

| Alat | Versi |
| --- | --- |
| macOS | 27.2.1, Apple M2, RAM 8 GB |
| Node.js | 26.8.1 |
| pnpm | 12.3.4, dikunci lewat `packageManager` |
| git | 2.55.0 |
| uv | 0.13.5 (Homebrew) |
| Python untuk `ml/` | 3.12.15 yang dikelola uv, bukan 3.12.14 dari Homebrew. Versi minor dikunci di `ml/.python-version` (D13) |
| Supabase CLI | 3.6.0 (Homebrew, `supabase/tap/supabase`), dipasang Yudhis 2026-12-12 untuk menjalankan migrasi (U32) |
| Vercel CLI | 69.1.0, dipasang di folder sementara lewat npm, tidak menjadi dependensi proyek. Dipakai untuk deploy pertama (U34) |

## Paket Node

| Paket | Versi | Dipakai di | Alasan | Alternatif yang dipertimbangkan |
| --- | --- | --- | --- | --- |
| zod | 4.6.7 | `content`, `web` | Skema konten, data progress tamu di `localStorage` (F1-07, U27), dan nanti input server action (brief bagian 7) | ajv dengan JSON Schema. Ditolak karena web tetap butuh Zod, jadi skemanya akan ada dua |
| typescript | 6.0.3 | akar | Cek tipe dengan `tsc` | TypeScript 7.0.2 (`latest`). Ditolak karena paketnya hanya mengekspor API `unstable/*`, sedangkan typescript-eslint 8.74.0 mensyaratkan `typescript <6.1.0` (dicek 2026-12-04). Dicek ulang 2026-12-11: typescript-eslint 8.75.0 dan eslint-config-next 16.5.1 masih sama (U15) |
| vitest | 5.1.2 | akar | Uji unit (brief bagian 19) | `node:test`. Ditolak karena brief memilih Vitest untuk seluruh proyek |
| vite | 8.4.1 | akar | Peer wajib Vitest 5 | Dibiarkan terpasang otomatis sebagai peer. Ditolak karena versinya jadi tidak tercatat di `package.json` |
| @types/node | 26.6.11 | akar | Tipe API Node untuk skrip | Tidak ada |
| eslint | 9.39.5 | akar, `web` | Lint (F1-01) | ESLint 10.16.0, yang dipasang create-next-app 16.5.1. Ditolak karena eslint-plugin-import 2.32.0, eslint-plugin-jsx-a11y 6.10.2, dan eslint-plugin-react 7.37.5 (dibawa eslint-config-next) mensyaratkan ESLint paling tinggi 9. Dokumentasi Next.js 16.5.1 menyebut ESLint 9 dan 10 sama-sama didukung. Dicek ulang kalau plugin itu sudah menerima ESLint 10 |
| @eslint/js | 9.39.5 | akar | Aturan `recommended` ESLint untuk `scripts/` dan `content/` | Tidak ada. Versinya mengikuti ESLint |
| typescript-eslint | 8.75.0 | akar | Lint TypeScript untuk `scripts/` dan `content/` (U21) | Hanya `tsc`. Ditolak karena definisi selesai di brief bagian 19 meminta lint dan pemeriksaan tipe sebagai dua pemeriksaan terpisah |

Skrip `.ts` dijalankan langsung oleh Node lewat type stripping, tanpa `tsx` (U14).

## Paket Node `web/`

Dipasang 2026-12-11 di F1-01. Versi dari create-next-app 16.5.1 dipakai kecuali disebut lain.

| Paket | Versi | Alasan | Alternatif yang dipertimbangkan |
| --- | --- | --- | --- |
| next | 16.5.1 | Framework (brief bagian 7). Versi terbaru saat dipasang | Tidak ada. Brief memilih Next.js 16 |
| react, react-dom | 19.3.1 | Dibutuhkan Next.js | Tidak ada |
| @types/react | 19.3.3 | Tipe React. Versi terbaru, karena create-next-app hanya menulis `^19` | Tidak ada |
| @types/react-dom | 19.3.0 | Tipe React DOM | Tidak ada |
| @types/node | 26.6.11 | Sama dengan akar. create-next-app menulis `^20`, sedangkan Vitest 5 mensyaratkan `^22` atau `>=24` | `@types/node@24` seperti panduan Vitest di dokumentasi Next.js. Ditolak karena mesin dan CI memakai Node 26 |
| typescript | 6.0.3 | Sama dengan akar (U15). create-next-app menulis `^5` | TypeScript 5.x. Ditolak supaya satu repo memakai satu versi |
| tailwindcss, @tailwindcss/turbopack | 4.3.5 | Tampilan (brief bagian 7). create-next-app memasang 4.3.3 lewat loader Turbopack, bukan PostCSS. Dinaikkan ke versi terbaru di minor yang sama | `@tailwindcss/postcss`. Tidak dipakai karena template resmi memakai loader Turbopack |
| eslint-config-next | 16.5.1 | Aturan lint Next.js, React, dan aksesibilitas (jsx-a11y). Versinya mengikuti `next` | Tidak ada |
| @vitejs/plugin-react | 6.3.1 | Transform JSX untuk uji Vitest, sesuai panduan Vitest di dokumentasi Next.js 16.5.1 | Tidak ada |
| @testing-library/react | 16.3.3 | Uji komponen (brief bagian 19) | Tidak ada. Brief memilih Testing Library |
| @testing-library/dom | 10.4.2 | Peer wajib `@testing-library/react` | Tidak ada |
| jsdom | 31.2.0 | Lingkungan DOM untuk Vitest. Butuh Node `^22.22.2`, `^24.15.0`, atau `>=26`, jadi `engines` di akar ikut diperketat | happy-dom. Ditolak karena panduan Next.js memakai jsdom |
| vitest | 5.1.2 | Sama dengan akar. Ditulis juga di `web/` supaya `vitest.config.ts` web tidak bergantung pada hoisting | Tidak ada |
| @playwright/test | 1.66.0 | Uji end-to-end (brief bagian 19). Browser: Chrome Headless Shell 160.0.8195.19 | Tidak ada. Brief memilih Playwright |
| @axe-core/playwright | 4.14.1 | Pemeriksaan axe di CI (brief bagian 19) dan syarat G1 | Lighthouse CI. Ditunda karena lebih berat, dan brief hanya meminta axe di CI |

`vite-tsconfig-paths` dari panduan Vitest Next.js tidak dipasang. Alias `@/` ditulis langsung di `web/vitest.config.ts`.

Dipasang 2026-12-12 di F1-08 (U32). Keduanya versi `latest` di npm saat itu.

| Paket | Versi | Alasan | Alternatif yang dipertimbangkan |
| --- | --- | --- | --- |
| @supabase/ssr | 0.12.7 | Klien Supabase di server yang menyimpan sesi di cookie: login Google dengan PKCE, penyegaran sesi di `proxy.ts`, dan keluar (brief bagian 7 dan 17). Dipakai sesuai panduan Supabase untuk Next.js | `@supabase/auth-helpers-nextjs`, yang menurut README `@supabase/ssr` sudah usang dan digantikan paket ini. Klien REST Auth buatan sendiri. Ditolak karena PKCE, penyegaran token, dan pemecahan cookie harus ditulis dan diuji ulang |
| @supabase/supabase-js | 2.120.0 | Peer wajib `@supabase/ssr` (`^2.114.0`). Juga dipakai untuk membaca tabel `profiles` | Tidak ada |

Dipasang 2026-12-14 di F4-01 dan F4-02 (U49, U50).

| Paket | Versi | Alasan | Alternatif yang dipertimbangkan |
| --- | --- | --- | --- |
| @mediapipe/tasks-vision | 1.3.0 | Membaca 21 titik tangan dari kamera di browser (brief bagian 7 dan 14). Versinya dijaga sama dengan `mediapipe` di `ml/`, jadi keduanya dinaikkan bersamaan. `scripts/copy-wasm.mjs` menyalin berkas WASM-nya ke `web/public/mediapipe/` sebelum `dev` dan `build` | 1.4.0, versi terbaru. Ditunda sampai sisi Python ikut naik |

## GitHub Actions

Di-pin per SHA commit dari rilis terbaru pada 2026-12-11. Input yang dipakai dicek dari `action.yml` di commit itu.

| Action | Versi | SHA |
| --- | --- | --- |
| actions/checkout | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| actions/setup-node | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| pnpm/action-setup | v6.1.1 | `73e46992e05b19abd31f2f3c20e0e7370d762115` |
| astral-sh/setup-uv | v10.4.2 | `36300bab3f61b84e19f32b6bd26b7897f3c7e951` |

CI memakai Node 26, sama dengan mesin lokal. Pada 2026-12-12, halaman Node.js Versions Vercel mencantumkan 26.x (default), 24.x, dan 22.x. Proyek Vercel memakai 26.x, dan log build pertama mencatat pnpm 12.3.4 lewat Corepack (U34).

## Paket Python (`ml/`)

Versi dependensi langsung ditulis persis di `ml/pyproject.toml`. `ml/requirements.txt` mengunci 24 paket pihak ketiga, termasuk paket turunan, ditambah `isyarat_ml` sendiri (U18). Lock dibuat dengan `uv pip compile --universal`, jadi berlaku juga di Linux untuk CI nanti.

| Paket | Versi | Dipakai di | Alasan | Alternatif yang dipertimbangkan |
| --- | --- | --- | --- | --- |
| mediapipe | 1.3.0 | `isyarat_ml.landmarker` | Mengambil 21 titik tangan dari gambar dataset (brief bagian 7). Wheel `py3-none-macosx_11_0_arm64` tersedia | 1.2.3 (11 November 2026). Versi 1.3.0 dirilis 3 Desember 2026, sehari sebelum dipasang. Catatan rilisnya tidak menyebut perubahan API Python yang memutus, dan API yang terpasang cocok dengan dokumentasi resmi. Kalau muncul regresi, turun ke 1.2.3 |
| numpy | 2.5.5 | `tests/`, nanti `features.py` | Array gambar untuk `mp.Image` dan titik tangan | Tidak ada. mediapipe sendiri membutuhkannya |
| pillow | 13.0.0 | `isyarat_ml.audit` | Membuka gambar dataset, menangkap berkas rusak, membaca orientasi EXIF, dan menghitung dHash (U19). Versinya sama dengan yang sudah dibawa matplotlib, jadi isi lock tidak berubah | OpenCV, yang ikut terpasang lewat mediapipe. Ditolak karena ambang dHash 6 bit diukur dengan resize LANCZOS dari Pillow, sedangkan resize OpenCV memakai implementasi lain, jadi ambangnya harus diukur ulang |
| pytest | 9.2.0 | extra `dev` | Uji Python (brief bagian 7) | `unittest` bawaan. Ditolak karena brief memilih pytest |
| uv_build | `>=0.13.5,<0.14` | build backend | Memasang `isyarat_ml` (layout `src/`) dalam mode editable. Vendornya sama dengan uv (D13) | hatchling atau setuptools, dari vendor lain. `PYTHONPATH=src`, yang harus ditulis di setiap perintah |

Paket turunan yang besar dibawa mediapipe dan tidak dipakai langsung: opencv-contrib-python 5.1.0.95, matplotlib 3.11.2, dan sounddevice 0.5.6. Ukuran venv 315 MB.

## Layanan eksternal

| Layanan | Cara pakai | Versi | Dokumentasi dibaca |
| --- | --- | --- | --- |
| YouTube IFrame Player API | Skrip `https://www.youtube.com/iframe_api`, dimuat saat pengguna menekan putar. Iframe di `https://www.youtube-nocookie.com/embed/` | Tidak berversi. YouTube memperbaruinya dari server | [Referensi API](https://developers.google.com/youtube/iframe_api_reference) dan [parameter pemutar](https://developers.google.com/youtube/player_parameters), 2026-12-11 |
| Supabase Auth dan Postgres | Dipanggil dari server lewat `@supabase/ssr`. Browser tidak menghubungi Supabase langsung | Layanan terkelola, tidak berversi. Klien dikunci lewat paket di atas | [Server-side auth untuk Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs), [Login with Google](https://supabase.com/docs/guides/auth/social-login/auth-google), [API keys](https://supabase.com/docs/guides/api/api-keys), dan [database migrations](https://supabase.com/docs/guides/deployment/database-migrations), 2026-12-12 |
| Login Google (OAuth 2.0) | Lewat penyedia Google di Supabase Auth, dengan klien OAuth jenis aplikasi web yang dibuat Yudhis. Cakupan: `openid`, `email`, `profile` | Tidak berversi | [Manage App Audience](https://support.google.com/cloud/answer/15549945) di Google Auth Platform, 2026-12-12 |

## Model

| Berkas | Sumber | SHA-256 | Ukuran | Lisensi |
| --- | --- | --- | --- | --- |
| `hand_landmarker.task` (float16, versi 1) | [URL berversi di brief](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). Last-Modified 26 April 2023 | `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1` | 7.819.105 byte | Apache-2.0 menurut [model card Hugging Face](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full) |

`python -m isyarat_ml.assets` mengunduh model ke `ml/data/models/`, yang diabaikan git. SHA-256-nya dicek setiap kali model dipakai. Pada 2026-12-04, tautan "latest" di dokumentasi resmi (Hugging Face, commit `74806d5`) memberi berkas yang sama persis.
