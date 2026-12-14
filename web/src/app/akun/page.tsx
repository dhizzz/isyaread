import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageContainer } from '@/components/page-container';
import { AccountData } from '@/features/account/account-data';
import { readAccount } from '@/features/auth/session';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Akun',
  description: 'Unduh data akunmu atau hapus akun isyaread.',
  path: '/akun',
});

const LINK = 'inline-flex min-h-11 items-center underline underline-offset-4';

/** The part that depends on the request: the session and ?dihapus=1 after a deletion. */
async function AccountPanel({ searchParams }: { searchParams: PageProps<'/akun'>['searchParams'] }) {
  const [account, params] = await Promise.all([readAccount(), searchParams]);

  if (params.dihapus === '1' && account.kind !== 'signed_in') {
    return (
      <div role="status" className="flex flex-col items-start gap-2">
        <p className="text-lg font-medium">Akun kamu sudah dihapus beserta semua progress di dalamnya.</p>
        <Link href="/" className={LINK}>
          Kembali ke beranda
        </Link>
      </div>
    );
  }
  if (account.kind === 'unconfigured') return <p>Akun belum bisa dipakai di server ini karena layanan akunnya belum diatur.</p>;
  if (account.kind === 'guest') {
    return (
      <p>
        Halaman ini untuk akun yang sudah masuk.{' '}
        <Link href="/masuk" className="underline underline-offset-4">
          Masuk dengan Google
        </Link>
      </p>
    );
  }
  return (
    <>
      <p>
        Masuk sebagai <strong className="[overflow-wrap:anywhere]">{account.label}</strong>.
      </p>
      <AccountData />
    </>
  );
}

// Brief §9 /akun, F2-08: download data and delete the account. Settings such as the dominant hand wait for the
// features that use them.
export default function AccountPage({ searchParams }: PageProps<'/akun'>) {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Akun</h1>
      <Suspense fallback={<p className="text-muted">Memuat akun…</p>}>
        <AccountPanel searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
