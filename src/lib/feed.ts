import { NAV_ITEMS, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/constants";
import { routing } from "@/i18n/routing";

/**
 * Shared builder for the syndication-ready RSS 2.0 feeds (dev.to / Medium).
 *
 * One feed per language (see /rss.xml for English and /[locale]/rss.xml for the
 * rest). Each feed declares its own <language>, links to that locale's pages,
 * and carries a rich teaser per topic in <content:encoded> with a canonical
 * link back to the interactive explainer.
 *
 * Localization note: the channel (title/description) is localized from the
 * app's own message catalog (messages/<locale>.json). Item *titles* come from
 * the English NAV_ITEMS catalog — the topic catalog isn't stored per-locale, so
 * to fully localize item titles, move the labels into messages and look them up
 * here. URLs and <language> are already correct per locale.
 */

const AUTHOR = "Amit Upadhyay";
const AUTHOR_EMAIL = "connect@amitupadhyay.com";
const COVER = `${SITE_URL}/logo.png`;
const PUB_START = Date.UTC(2026, 0, 1);  // Jan 1 2026
const PUB_END   = Date.UTC(2026, 5, 25); // Jun 25 2026

// locale -> RSS <language> (BCP-47)
const RSS_LANG: Record<string, string> = {
  en: "en",
  fr: "fr",
  ja: "ja",
  zh: "zh",
  de: "de",
  hi: "hi",
  hin: "hi-Latn",
};

function cdata(value: string) {
  return `<![CDATA[${String(value ?? "").replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toTags(values: string[]) {
  const seen = new Set<string>();
  for (const v of values) {
    const clean = v.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (clean) seen.add(clean);
    if (seen.size >= 4) break;
  }
  return [...seen];
}

/** Absolute, locale-aware URL. Default locale ('en') is unprefixed ('as-needed'). */
function localeUrl(locale: string, href: string) {
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  return `${SITE_URL}${prefix}${href}`;
}

async function localizedChannel(locale: string) {
  if (locale === routing.defaultLocale) {
    return { title: SITE_TITLE, description: SITE_DESCRIPTION };
  }
  try {
    const messages = (await import(`../../messages/${locale}.json`)).default as {
      home?: { title?: string; subtitle?: string };
    };
    return {
      title: messages.home?.title ?? SITE_TITLE,
      description: messages.home?.subtitle ?? SITE_DESCRIPTION,
    };
  } catch {
    return { title: SITE_TITLE, description: SITE_DESCRIPTION };
  }
}

/** Build the RSS XML string for one locale. */
export async function renderTopicFeed(locale: string): Promise<string> {
  const now = new Date().toUTCString();
  const lang = RSS_LANG[locale] ?? locale;
  const { title: channelTitle, description: channelDescription } = await localizedChannel(locale);
  const selfHref = localeUrl(locale, "/rss.xml");

  const topics = NAV_ITEMS.flatMap((category) =>
    (category.children ?? []).map((topic) => ({ category, topic })),
  );

  const step = topics.length > 1 ? (PUB_END - PUB_START) / (topics.length - 1) : 0;

  const items = topics
    .map(({ category, topic }, index) => {
      const url = localeUrl(locale, topic.href);
      const title = `${topic.label} · ${category.label}`;
      const description = `How ${topic.label} works — a visual, interactive explainer from ${SITE_TITLE}.`;
      const pubDate = new Date(PUB_START + index * step).toUTCString();

      const html = `
        <p><img src="${COVER}" alt="${escapeXml(topic.label)}" /></p>
        <p>${escapeXml(description)}</p>
        <p>Step through ${escapeXml(topic.label)} with animated diagrams and runnable examples instead of walls of text.</p>
        <p>▶ <a href="${url}">Open the interactive ${escapeXml(category.label)} explainer on ${SITE_TITLE} →</a></p>
        <p><em>Originally published at <a href="${url}">${url}</a></em></p>`.trim();

      const categories = toTags([category.label, topic.label])
        .map((t) => `<category>${cdata(t)}</category>`)
        .join("\n      ");

      return `
    <item>
      <title>${cdata(title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${pubDate}</pubDate>
      <dc:creator>${cdata(AUTHOR)}</dc:creator>
      <description>${cdata(description)}</description>
      <content:encoded>${cdata(html)}</content:encoded>
      <media:content url="${COVER}" medium="image" />
      ${categories}
    </item>`.trim();
    })
    .join("\n  ");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(channelTitle)}</title>
    <link>${localeUrl(locale, "/")}</link>
    <description>${escapeXml(channelDescription)}</description>
    <language>${lang}</language>
    <atom:link href="${selfHref}" rel="self" type="application/rss+xml" />
    <managingEditor>${AUTHOR_EMAIL} (${AUTHOR})</managingEditor>
    <copyright>Copyright ${new Date().getFullYear()} ${AUTHOR} and ${SITE_TITLE}</copyright>
    <lastBuildDate>${now}</lastBuildDate>
    ${items}
  </channel>
</rss>`;
}

export const FEED_HEADERS = {
  "content-type": "application/rss+xml; charset=utf-8",
  "cache-control": "public, max-age=3600, s-maxage=86400",
} as const;
