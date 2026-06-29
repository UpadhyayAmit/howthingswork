import { FEED_HEADERS, renderTopicFeed } from "@/lib/feed";
import { routing } from "@/i18n/routing";

/**
 * /<locale>/rss.xml — per-language syndication feed (one file per locale).
 * English is served unprefixed at /rss.xml, so the default locale is excluded
 * here ('as-needed' prefixing).
 */
export const dynamic = "force-static";

export function generateStaticParams() {
  return routing.locales
    .filter((locale) => locale !== routing.defaultLocale)
    .map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const xml = await renderTopicFeed(locale);
  return new Response(xml, { headers: FEED_HEADERS });
}
