import Link from 'next/link';
import { Suspense } from 'react';
import { CurrentNavLinks } from '@/components/current-nav-links';
import { NavLinks } from '@/components/nav-links';
import { AccountArea } from '@/features/auth/account-area';
import { SystemSwitcher } from '@/features/learn/system-switcher';
import { MAIN_NAV } from '@/lib/navigation';

export function SiteHeader() {
  return (
    <header className="border-b border-muted/30 bg-surface">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-6">
        <Link href="/" className="order-1 inline-flex min-h-11 items-center rounded-control text-lg font-bold">
          isyaread
        </Link>
        {/*
         * Narrow screens: the logo and the account item share the first row and this group fills the second. From sm
         * up, the order is logo, this group, account item. -ml-3 lines the first link's text up with the logo when
         * this group sits under it.
         */}
        <div className="order-3 -ml-3 flex w-full flex-wrap items-center gap-x-4 sm:order-2 sm:ml-auto sm:w-auto">
          <nav aria-label="Utama">
            {/*
             * With cacheComponents on, usePathname suspends on routes whose params are unknown at build time, and the
             * Next.js 16.5.1 docs ask for a Suspense boundary. The fallback is the same links without the current mark.
             */}
            <Suspense fallback={<NavLinks items={MAIN_NAV} pathname={null} />}>
              <CurrentNavLinks items={MAIN_NAV} />
            </Suspense>
          </nav>
          <SystemSwitcher />
        </div>
        {/* -mr-3 cancels the item's padding so its text lines up with the header's right edge, like the nav links. */}
        <div className="order-2 -mr-3 ml-auto sm:order-3 sm:ml-0">
          {/* No fallback: showing Masuk before the session is read would mislead someone who is signed in. */}
          <Suspense fallback={null}>
            <AccountArea />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
