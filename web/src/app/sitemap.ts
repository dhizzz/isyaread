import type { MetadataRoute } from 'next';
import { entryHref } from '@/features/dictionary/search';
import { lessonHref } from '@/features/learn/catalog';
import { modules, signs } from '@/lib/content';
import { siteUrl } from '@/lib/site';

// Public pages only. /masuk and /auth are left out: there is nothing there for a search engine to show.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const paths = [
    '/',
    '/belajar',
    '/belajar/bisindo',
    '/belajar/sibi',
    ...modules.flatMap((contentModule) =>
      contentModule.lessons.filter((lesson) => lesson.published).map((lesson) => lessonHref(contentModule.system, lesson.slug)),
    ),
    '/kamus',
    ...signs.map(entryHref),
    '/tentang',
    '/privasi',
  ];
  return paths.map((path) => ({ url: new URL(path, base).toString() }));
}
