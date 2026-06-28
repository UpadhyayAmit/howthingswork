'use client';

import { usePathname } from '@/i18n/navigation';
import { NAV_ITEMS } from '@/lib/constants';
import { PageFeedback } from './PageFeedback';
import { PageReactions } from './PageReactions';
import CommentsSection from './CommentsSection';

const ARTICLE_PATHS = new Set(
  NAV_ITEMS.flatMap((item) => item.children?.map((child) => child.href) ?? []),
);

function slugFromPath(pathname: string) {
  return pathname.replace(/^\/+/, '').replace(/\/+$/, '');
}

export default function ArticleEngagement() {
  const pathname = usePathname();
  if (!ARTICLE_PATHS.has(pathname)) return null;

  const slug = slugFromPath(pathname);

  return (
    <section className="mx-auto mt-12 w-full max-w-6xl rounded-2xl border border-border/60 bg-surface/80 p-5 shadow-xl shadow-black/10 md:p-7">
      <div className="mb-6">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-text-muted">Join the discussion</p>
        <PageReactions slug={slug} />
      </div>
      <PageFeedback slug={slug} />
      <CommentsSection slug={slug} />
    </section>
  );
}
