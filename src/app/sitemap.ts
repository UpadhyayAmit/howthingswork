import type { MetadataRoute } from 'next';
import { NAV_ITEMS, SITE_URL } from '@/lib/constants';
import { routing } from '@/i18n/routing';

const STATIC_PATHS = ['/', '/about', '/privacy', '/terms'];

function localizedPath(path: string, locale: string) {
  const prefix = locale === routing.defaultLocale ? '' : `/${locale}`;
  return `${SITE_URL}${prefix}${path === '/' ? '' : path}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const topicPaths = NAV_ITEMS.flatMap((item) => [item.href, ...(item.children?.map((child) => child.href) ?? [])]);
  const paths = Array.from(new Set([...STATIC_PATHS, ...topicPaths]));

  return routing.locales.flatMap((locale) =>
    paths.map((path) => ({
      url: localizedPath(path, locale),
      lastModified: new Date(),
      changeFrequency: path === '/' ? 'weekly' : 'monthly',
      priority: path === '/' ? 1 : path.split('/').length === 2 ? 0.8 : 0.6,
    })),
  );
}
