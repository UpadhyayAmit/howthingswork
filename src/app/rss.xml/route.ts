import { NAV_ITEMS, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from '@/lib/constants';

export const dynamic = 'force-static';

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function absoluteUrl(path: string) {
  return `${SITE_URL}${path === '/' ? '' : path}`;
}

function feedItems() {
  const staticItems = [
    { href: '/', label: SITE_TITLE, description: SITE_DESCRIPTION },
    { href: '/about', label: 'About How Things Work', description: 'About Amit Upadhyay and the How Things Work project.' },
    { href: '/privacy', label: 'Privacy Policy', description: 'How How Things Work handles privacy and data.' },
    { href: '/terms', label: 'Terms of Use', description: 'Terms for using How Things Work.' },
  ];

  const navItems = NAV_ITEMS.flatMap((item) => [
    { href: item.href, label: item.label, description: `Visual explanations for ${item.label}.` },
    ...(item.children?.map((child) => ({
      href: child.href,
      label: child.label,
      description: `${child.label} explained visually on How Things Work.`,
    })) ?? []),
  ]);

  return [...staticItems, ...navItems];
}

export function GET() {
  const now = new Date().toUTCString();
  const items = feedItems()
    .map(
      (item) => `
    <item>
      <title>${escapeXml(item.label)}</title>
      <link>${escapeXml(absoluteUrl(item.href))}</link>
      <guid>${escapeXml(absoluteUrl(item.href))}</guid>
      <description>${escapeXml(item.description)}</description>
      <pubDate>${now}</pubDate>
    </item>`,
    )
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(SITE_TITLE)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en</language>
    <lastBuildDate>${now}</lastBuildDate>${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
