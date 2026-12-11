import Link from 'next/link';
import { Suspense } from 'react';
import { CurrentNavLinks } from '@/components/current-nav-links';
import { NavLinks } from '@/components/nav-links';
import { SystemSwitcher } from '@/features/learn/system-switcher';
import { MAIN_NAV } from '@/lib/navigation';

export function SiteHeader() {
  return (
    <header className="border-b border-muted/30 bg-surface">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center rounded-control text-lg font-bold">
          isyaread
        </Link>
        {/* -ml-3 lines the first link's text up with the logo when this group wraps under it on narrow screens. */}
        <div className="-ml-3 flex flex-wrap items-center gap-x-4">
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
      </div>
    </header>
  );
}
