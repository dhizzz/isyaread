import type { Metadata } from 'next';

export const SITE_NAME = 'isyaread';
export const SITE_DESCRIPTION = 'Web belajar bahasa isyarat BISINDO dan SIBI: video, kamus, dan latihan mengeja.';

/** Link preview size recommended by the Open Graph image docs of Next.js 16.5.1. */
export const PREVIEW_SIZE = { width: 1200, height: 630 };

/** The site-wide preview drawn by app/opengraph-image.tsx. */
export const SITE_IMAGE = { url: '/opengraph-image', alt: `${SITE_NAME}: belajar bahasa isyarat BISINDO dan SIBI` };

/**
 * Absolute address of the site, for metadata that needs full URLs (link previews, sitemap, robots). On Vercel,
 * VERCEL_PROJECT_PRODUCTION_URL is the production host without a scheme, set at build and run time and in preview
 * deployments too, so previews still point shared links at production. Elsewhere it is the local dev server.
 */
export function siteUrl(env: Record<string, string | undefined> = process.env): URL {
  const host = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return new URL(host ? `https://${host}` : 'http://localhost:3000');
}

type PageMetadataInput = {
  /** Page title without the site name; the layout template adds it to <title>. */
  title: string;
  description: string;
  /** Site-relative path of the page, used as the canonical and shared address. */
  path: string;
  /** Preview picture; the site-wide one unless the page draws its own. */
  image?: { url: string; alt: string };
};

/**
 * Metadata for one page. Next.js replaces a parent's openGraph and twitter objects instead of merging them, and a page
 * that sets openGraph also drops the root opengraph-image (seen in the 16.5.1 build), so every page sets them whole,
 * picture included, through this helper.
 */
export function pageMetadata({ title, description, path, image = SITE_IMAGE }: PageMetadataInput): Metadata {
  const fullTitle = `${title} · ${SITE_NAME}`;
  const images = [{ ...image, ...PREVIEW_SIZE, type: 'image/png' }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'id_ID', url: path, title: fullTitle, description, images },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images },
  };
}
