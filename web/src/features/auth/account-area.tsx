import { AccountSync } from '@/features/account/account-sync';
import { AccountNav } from '@/features/auth/account-nav';
import { signOut } from '@/features/auth/actions';
import { readAccount } from '@/features/auth/session';

/**
 * Reads the session at request time. Placed inside <Suspense> in the header, so every page keeps its prerendered
 * shell and only this item streams in (Cache Components, Next.js 16.5.1 cookies() docs). AccountSync then tells the
 * progress hooks whether to use this browser or the account (U42).
 */
export async function AccountArea() {
  const state = await readAccount();
  return (
    <>
      <AccountNav state={state} signOutAction={signOut} />
      <AccountSync signedIn={state.kind === 'signed_in'} />
    </>
  );
}
