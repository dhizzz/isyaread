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

## Paket Node

| Paket | Versi | Dipakai di | Alasan | Alternatif yang dipertimbangkan |
| --- | --- | --- | --- | --- |
| zod | 4.6.7 | `content` | Skema konten, dan nanti input server action (brief bagian 7) | ajv dengan JSON Schema. Ditolak karena web tetap butuh Zod, jadi skemanya akan ada dua |
| typescript | 6.0.3 | akar | Cek tipe dengan `tsc` | TypeScript 7.0.2 (`latest`). Ditolak karena paketnya hanya mengekspor API `unstable/*`, sedangkan typescript-eslint 8.74.0 mensyaratkan `typescript <6.1.0` (dicek 2026-12-04) |
| vitest | 5.1.2 | akar | Uji unit (brief bagian 19) | `node:test`. Ditolak karena brief memilih Vitest untuk seluruh proyek |
| vite | 8.4.1 | akar | Peer wajib Vitest 5 | Dibiarkan terpasang otomatis sebagai peer. Ditolak karena versinya jadi tidak tercatat di `package.json` |
| @types/node | 26.6.11 | akar | Tipe API Node untuk skrip | Tidak ada |

Skrip `.ts` dijalankan langsung oleh Node lewat type stripping, tanpa `tsx` (U14).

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

## Model

| Berkas | Sumber | SHA-256 | Ukuran | Lisensi |
| --- | --- | --- | --- | --- |
| `hand_landmarker.task` (float16, versi 1) | [URL berversi di brief](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). Last-Modified 26 April 2023 | `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1` | 7.819.105 byte | Apache-2.0 menurut [model card Hugging Face](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full) |

`python -m isyarat_ml.assets` mengunduh model ke `ml/data/models/`, yang diabaikan git. SHA-256-nya dicek setiap kali model dipakai. Pada 2026-12-04, tautan "latest" di dokumentasi resmi (Hugging Face, commit `74806d5`) memberi berkas yang sama persis.
