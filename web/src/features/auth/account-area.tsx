import { AccountNav } from '@/features/auth/account-nav';
import { signOut } from '@/features/auth/actions';
import { readAccount } from '@/features/auth/session';

/**
 * Reads the session at request time. Placed inside <Suspense> in the header, so every page keeps its prerendered
 * shell and only this item streams in (Cache Components, Next.js 16.5.1 cookies() docs).
 */
export async function AccountArea() {
  return <AccountNav state={await readAccount()} signOutAction={signOut} />;
}
