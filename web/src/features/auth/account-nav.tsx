import Link from 'next/link';
import type { AccountState } from '@/features/auth/account';

// Same look as the main nav links, so the account item reads as part of the header.
const ITEM = 'inline-flex min-h-11 items-center rounded-control px-3 text-text underline-offset-4 hover:underline';

type Props = {
  state: AccountState;
  /** The sign-out Server Action, passed in so this stays a plain component. */
  signOutAction: () => Promise<void>;
};

/** The header's account item: Masuk for guests, or the account name (a link to /akun) and Keluar. Nothing when login
 * is not set up. */
export function AccountNav({ state, signOutAction }: Props) {
  if (state.kind === 'unconfigured') return null;
  if (state.kind === 'guest') {
    return (
      <Link href="/masuk" className={ITEM}>
        Masuk
      </Link>
    );
  }
  return (
    <div className="flex min-w-0 items-center">
      {/* The name opens the account page. Long Google names are cut off; the title keeps the full name on hover. */}
      <Link href="/akun" title={state.label} className="inline-flex min-h-11 max-w-32 items-center px-3 text-sm text-muted underline-offset-4 hover:underline sm:max-w-40">
        <span className="truncate">{state.label}</span>
      </Link>
      <form action={signOutAction}>
        <button type="submit" className={`${ITEM} cursor-pointer`}>
          Keluar
        </button>
      </form>
    </div>
  );
}
