import { FEED_HEADERS, renderTopicFeed } from "@/lib/feed";
import { routing } from "@/i18n/routing";

/**
 * /rss.xml — English (default-locale) syndication feed for dev.to / Medium.
 * Per-language feeds live at /<locale>/rss.xml (and /<locale>/feed.xml).
 */
export const dynamic = "force-static";

export async function GET() {
  const xml = await renderTopicFeed(routing.defaultLocale);
  return new Response(xml, { headers: FEED_HEADERS });
}
