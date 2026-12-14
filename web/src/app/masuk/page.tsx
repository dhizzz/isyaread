import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageContainer } from '@/components/page-container';
import { loginErrorMessage } from '@/features/auth/account';
import { signOut } from '@/features/auth/actions';
import { readAccount } from '@/features/auth/session';
import { supabaseEnv, supabaseHost } from '@/lib/supabase/env';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Masuk',
  description: 'Masuk ke isyaread dan apa saja yang disimpan untuk akunmu.',
  path: '/masuk',
});

const PRIMARY =
  'inline-flex min-h-11 w-fit items-center rounded-control bg-primary px-5 font-semibold text-on-primary';
const SECONDARY =
  'inline-flex min-h-11 w-fit cursor-pointer items-center rounded-control border border-muted/60 px-4 font-medium';
const LINK = 'underline underline-offset-4';

/** The part that depends on the request: the session and the ?galat= code. */
async function LoginPanel({ searchParams }: { searchParams: PageProps<'/masuk'>['searchParams'] }) {
  const [account, params] = await Promise.all([readAccount(), searchParams]);
  const env = supabaseEnv();

  if (account.kind === 'unconfigured' || !env) {
    return <p>Masuk belum bisa dipakai di server ini karena layanan akunnya belum diatur.</p>;
  }

  if (account.kind === 'signed_in') {
    return (
      <div className="flex flex-col gap-3">
        <p>
          Kamu sudah masuk sebagai <strong className="[overflow-wrap:anywhere]">{account.label}</strong>.
        </p>
        <form action={signOut}>
          <button type="submit" className={SECONDARY}>
            Keluar
          </button>
        </form>
      </div>
    );
  }

  const error = loginErrorMessage(params.galat);
  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="rounded-card border border-danger/60 bg-surface p-4">
          {error}
        </p>
      )}
      {/* A plain link: /auth/google is a Route Handler that redirects to Google, which a prefetch must never trigger. */}
      <a href="/auth/google" className={PRIMARY}>
        Masuk dengan Google
      </a>
      <p className="text-sm text-muted">
        Layar izin Google akan menampilkan alamat {supabaseHost(env)}. Itu alamat Supabase, layanan akun yang dipakai
        isyaread.
      </p>
    </div>
  );
}

export default function LoginPage({ searchParams }: PageProps<'/masuk'>) {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Masuk</h1>
      <p className="text-lg">
        Masuk dengan akun Google tidak wajib. Tanpa masuk, semua materi tetap bisa dipakai dan progress tersimpan di
        browser ini.
      </p>
      <Suspense fallback={<p className="text-muted">Memeriksa status masuk…</p>}>
        <LoginPanel searchParams={searchParams} />
      </Suspense>
      <section aria-labelledby="yang-disimpan" className="mt-4 flex flex-col gap-3">
        <h2 id="yang-disimpan" className="text-2xl font-semibold">
          Yang disimpan saat masuk
        </h2>
        <p>
          Google membagikan nama, alamat email, alamat foto profil, dan ID akun Google-mu. Data itu disimpan di Supabase,
          dan namamu disalin ke profil isyaread untuk ditampilkan di header.
        </p>
        <p>
          Setelah masuk, progress belajar disimpan di akun, dan progress yang sudah ada di browser ini digabung ke akun
          satu kali. Data akun bisa diunduh dan akun bisa dihapus di halaman Akun.{' '}
          <Link href="/privasi" className={LINK}>
            Baca penjelasan privasi
          </Link>
        </p>
      </section>
    </PageContainer>
  );
}
