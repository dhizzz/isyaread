import { describe, expect, it } from 'vitest';
import { pageMetadata, siteUrl } from '@/lib/site';

describe('siteUrl', () => {
  it('uses the Vercel production host, which comes without a scheme', () => {
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'contoh.vercel.app' }).toString()).toBe('https://contoh.vercel.app/');
  });

  it('falls back to the local dev server', () => {
    expect(siteUrl({}).toString()).toBe('http://localhost:3000/');
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: ' ' }).toString()).toBe('http://localhost:3000/');
  });
});

describe('pageMetadata', () => {
  it('sets the shared preview fields whole, since Next.js does not merge them with the layout', () => {
    const metadata = pageMetadata({ title: 'Kamus', description: 'Cari isyarat.', path: '/kamus' });
    expect(metadata.title).toBe('Kamus');
    expect(metadata.alternates?.canonical).toBe('/kamus');
    expect(metadata.openGraph).toMatchObject({ siteName: 'isyaread', locale: 'id_ID', url: '/kamus', title: 'Kamus · isyaread' });
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image', description: 'Cari isyarat.' });
    expect(metadata.openGraph?.images).toEqual([{ url: '/opengraph-image', alt: expect.any(String), width: 1200, height: 630, type: 'image/png' }]);
  });

  it('uses the picture a page draws itself', () => {
    const metadata = pageMetadata({ title: 'A', description: 'Huruf A.', path: '/kamus/bisindo/a', image: { url: '/kamus/bisindo/a/opengraph-image', alt: 'A' } });
    expect(metadata.twitter?.images).toEqual([expect.objectContaining({ url: '/kamus/bisindo/a/opengraph-image', alt: 'A' })]);
  });
});
