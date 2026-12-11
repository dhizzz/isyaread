import Link from 'next/link';
import { FOOTER_NAV } from '@/lib/navigation';

const SOURCE_URL = 'https://github.com/dhizzz/isyaread';

export function SiteFooter() {
  return (
    <footer className="border-t border-muted/30">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-sm text-muted sm:px-6">
        <nav aria-label="Kaki halaman" className="-mx-3">
          {/* The negative margins cancel the link padding, so the text lines up with the page edges. */}
          <ul className="flex flex-wrap gap-x-1">
            {FOOTER_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-11 items-center rounded-control px-3 underline underline-offset-4">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <a href={SOURCE_URL} className="-mx-3 inline-flex min-h-11 items-center rounded-control px-3 underline underline-offset-4">
          Kode sumber di GitHub
        </a>
      </div>
    </footer>
  );
}
