// Pure helpers for the login UI. The session itself is read in session.ts.

export type AccountState =
  /** Supabase settings are absent, so the site runs for guests only. */
  | { kind: 'unconfigured' }
  | { kind: 'guest' }
  | { kind: 'signed_in'; label: string };

/** Name shown for a signed-in account: the profile name, else the email, else a generic label. */
export function accountLabel(displayName: unknown, email: unknown): string {
  for (const value of [displayName, email]) {
    if (typeof value === 'string' && value.trim() !== '') return value.trim();
  }
  return 'Akun Google';
}

/** Codes the auth routes put in /masuk?galat=..., each with the message the login page shows. */
export const LOGIN_ERRORS = {
  batal: 'Masuk dibatalkan atau ditolak oleh Google. Kamu bisa mencoba lagi.',
  gagal: 'Masuk tidak bisa diselesaikan. Coba lagi beberapa saat lagi.',
  mulai: 'Masuk dengan Google tidak bisa dimulai. Coba lagi beberapa saat lagi.',
  keluar: 'Keluar tidak berhasil. Coba lagi beberapa saat lagi.',
} as const;

export type LoginErrorCode = keyof typeof LOGIN_ERRORS;

/** The message for a ?galat= value, or null for none or an unknown code. */
export function loginErrorMessage(code: string | string[] | undefined): string | null {
  if (typeof code !== 'string' || !Object.hasOwn(LOGIN_ERRORS, code)) return null;
  return LOGIN_ERRORS[code as LoginErrorCode];
}

export function loginErrorPath(code: LoginErrorCode): string {
  return `/masuk?galat=${code}`;
}
