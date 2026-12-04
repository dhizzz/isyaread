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

## Paket Node

| Paket | Versi | Dipakai di | Alasan | Alternatif yang dipertimbangkan |
| --- | --- | --- | --- | --- |
| zod | 4.6.7 | `content` | Skema konten, dan nanti input server action (brief bagian 7) | ajv dengan JSON Schema. Ditolak karena web tetap butuh Zod, jadi skemanya akan ada dua |
| typescript | 6.0.3 | akar | Cek tipe dengan `tsc` | TypeScript 7.0.2 (`latest`). Ditolak karena paketnya hanya mengekspor API `unstable/*`, sedangkan typescript-eslint 8.74.0 mensyaratkan `typescript <6.1.0` (dicek 2026-12-04) |
| vitest | 5.1.2 | akar | Uji unit (brief bagian 19) | `node:test`. Ditolak karena brief memilih Vitest untuk seluruh proyek |
| vite | 8.4.1 | akar | Peer wajib Vitest 5 | Dibiarkan terpasang otomatis sebagai peer. Ditolak karena versinya jadi tidak tercatat di `package.json` |
| @types/node | 26.6.11 | akar | Tipe API Node untuk skrip | Tidak ada |

Skrip `.ts` dijalankan langsung oleh Node lewat type stripping, tanpa `tsx` (U14).
