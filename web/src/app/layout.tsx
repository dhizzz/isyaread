import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from '@/lib/site';
import './globals.css';

// Brief §10 font. next/font downloads it at build time and serves it from this site, so the browser never asks Google.
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-jakarta',
});

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'id_ID', url: '/', title: SITE_NAME, description: SITE_DESCRIPTION },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: SITE_DESCRIPTION },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {/* Moved off-screen until focused. Tailwind's not-sr-only would also reset the padding to 0. */}
        <a
          href="#konten"
          className="absolute top-2 left-2 z-10 -translate-y-[200%] rounded-control bg-primary px-4 py-3 font-semibold text-on-primary focus:translate-y-0"
        >
          Lewati ke konten utama
        </a>
        <SiteHeader />
        {/* tabIndex -1 lets the skip link move keyboard focus here, not only scroll. */}
        <main id="konten" tabIndex={-1} className="flex flex-1 flex-col">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
