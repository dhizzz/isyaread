/** Everything that can stop or disturb the webcam practice (brief §13 "Kode galat"). */
export type PracticeErrorCode =
  | 'INSECURE_CONTEXT'
  | 'PERMISSION_DENIED'
  | 'NO_CAMERA'
  | 'CAMERA_BUSY'
  | 'CONSTRAINT_FAILED'
  | 'CAMERA_LOST'
  | 'ASSET_FAILED'
  | 'GPU_UNAVAILABLE'
  | 'MODEL_MISMATCH'
  | 'TOO_SLOW'
  | 'SMALL_SCREEN';

/** Handled by the app itself: the camera opens without size limits. */
export type SilentErrorCode = 'CONSTRAINT_FAILED';
export type VisibleErrorCode = Exclude<PracticeErrorCode, SilentErrorCode>;

export type ErrorMessage = {
  title: string;
  steps: readonly string[];
  /** The label of the button that tries again, or null when trying again here cannot help. */
  retry: string | null;
};

export const ERROR_MESSAGES: Record<VisibleErrorCode, ErrorMessage> = {
  INSECURE_CONTEXT: {
    title: 'Kamera hanya bisa dipakai lewat HTTPS.',
    steps: ['Buka situs ini dengan alamat yang diawali https://, atau pakai browser lain yang mendukung kamera.'],
    retry: null,
  },
  PERMISSION_DENIED: {
    title: 'Kamera belum diizinkan.',
    steps: [
      'Chrome dan Edge: buka ikon di sebelah kiri bilah alamat, izinkan kamera, lalu coba lagi.',
      'Firefox: hapus blokir kamera lewat ikon izin di bilah alamat, lalu coba lagi.',
      'Safari: buka menu Safari, Pengaturan untuk situs ini, lalu izinkan kamera.',
      'Kalau tetap gagal, cek izin kamera untuk browser ini di pengaturan komputer.',
    ],
    retry: 'Coba lagi',
  },
  NO_CAMERA: {
    title: 'Kamera tidak ditemukan.',
    steps: ['Sambungkan kamera ke komputer, lalu coba lagi.'],
    retry: 'Coba lagi',
  },
  CAMERA_BUSY: {
    title: 'Kamera tidak bisa dibuka, mungkin sedang dipakai aplikasi lain.',
    steps: ['Tutup aplikasi rapat atau perekam video yang memakai kamera, lalu coba lagi.'],
    retry: 'Coba lagi',
  },
  CAMERA_LOST: {
    title: 'Kamera terputus.',
    steps: ['Periksa sambungan kamera, lalu sambungkan ulang.'],
    retry: 'Sambungkan ulang',
  },
  ASSET_FAILED: {
    title: 'Detektor tangan gagal dimuat.',
    steps: ['Periksa koneksi internet, lalu coba lagi.'],
    retry: 'Coba lagi',
  },
  // Only for browsers without WebGL. When WebGL works but the GPU delegate does not, the detector moves to the CPU
  // without a message (brief §13). MediaPipe needs WebGL even on the CPU (U50).
  GPU_UNAVAILABLE: {
    title: 'Browser ini tidak bisa menjalankan pembaca tangan.',
    steps: ['Nyalakan akselerasi perangkat keras (WebGL) di pengaturan browser lalu mulai ulang browsernya, atau pakai browser lain.'],
    retry: 'Coba lagi',
  },
  MODEL_MISMATCH: {
    title: 'Berkas detektor tangan tidak cocok dengan versi situs ini.',
    steps: ['Muat ulang halaman untuk mengambil berkas yang benar.'],
    retry: 'Muat ulang halaman',
  },
  TOO_SLOW: {
    title: 'Pembacaan tangan berjalan lambat.',
    steps: ['Tutup tab atau aplikasi lain yang berat. Pembacaan dibuat lebih jarang supaya komputer tidak terbebani.'],
    retry: null,
  },
  SMALL_SCREEN: {
    title: 'Latihan webcam untuk laptop dan komputer.',
    steps: ['Buka halaman ini di laptop atau komputer, dengan jendela browser yang lebar. Materi dan kuis tetap bisa dipakai di perangkat ini.'],
    retry: null,
  },
};
