import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    // /auth only starts and finishes Google login; crawling it would just bounce through redirects.
    rules: { userAgent: '*', allow: '/', disallow: '/auth/' },
    sitemap: new URL('/sitemap.xml', siteUrl()).toString(),
  };
}
