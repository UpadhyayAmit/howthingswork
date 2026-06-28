'use client';

import { useEffect, useRef, useState } from 'react';
import { useUser, useClerk } from '@clerk/nextjs';
import { authReturnProps } from '@/lib/auth-return-url';

const EMOJI_OPTIONS = [
  { emoji: '🔥', label: 'Fire' },
  { emoji: '💡', label: 'Insight' },
  { emoji: '✨', label: 'Amazing' },
  { emoji: '🎯', label: 'On point' },
  { emoji: '👏', label: 'Applause' },
  { emoji: '🤯', label: 'Mind blown' },
];

interface ReactionCount {
  emoji: string;
  count: number;
}

interface Props {
  slug: string;
}

export function PageReactions({ slug }: Props) {
  const { isLoaded, isSignedIn } = useUser();
  const { openSignIn } = useClerk();
  const [counts, setCounts] = useState<ReactionCount[]>([]);
  const [userReactions, setUserReactions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const shareRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/reactions?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((data) => {
        setCounts(data.counts ?? []);
        setUserReactions(data.userReactions ?? []);
        setLoading(false);
      });
  }, [slug]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (shareRef.current && !shareRef.current.contains(e.target as Node)) setShareOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  async function toggleReaction(emoji: string) {
    if (!isLoaded) return;
    if (!isSignedIn) {
      openSignIn(authReturnProps());
      return;
    }

    const res = await fetch('/api/reactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, emoji }),
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.action === 'added') {
      setUserReactions((prev) => [...prev, emoji]);
      setCounts((prev) => {
        const exists = prev.find((c) => c.emoji === emoji);
        if (exists) return prev.map((c) => (c.emoji === emoji ? { ...c, count: c.count + 1 } : c));
        return [...prev, { emoji, count: 1 }];
      });
    } else {
      setUserReactions((prev) => prev.filter((e) => e !== emoji));
      setCounts((prev) => prev.map((c) => (c.emoji === emoji ? { ...c, count: c.count - 1 } : c)).filter((c) => c.count > 0));
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    setShareOpen(false);
  }

  function shareVia(platform: 'twitter' | 'linkedin') {
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(document.title);
    const links: Record<string, string> = {
      twitter: `https://x.com/intent/tweet?url=${url}&text=${title}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    };
    window.open(links[platform], '_blank', 'noopener,noreferrer');
    setShareOpen(false);
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {EMOJI_OPTIONS.map(({ emoji, label }) => {
          const count = counts.find((c) => c.emoji === emoji)?.count ?? 0;
          const selected = userReactions.includes(emoji);
          return (
          <button
            key={emoji}
            onClick={() => toggleReaction(emoji)}
            title={label}
            className={`flex h-10 min-w-16 shrink-0 items-center justify-center gap-2 rounded-full border px-3 text-sm transition-all ${
              selected
                ? 'border-accent/60 bg-accent/10 text-accent'
                : 'border-border/60 bg-surface-2 text-text-secondary hover:border-accent/40 hover:text-text-primary'
            }`}
          >
            <span className="text-lg leading-none">{emoji}</span>
            <span className="font-mono text-xs">{loading ? '0' : count}</span>
          </button>
          );
        })}
      </div>

      <div className="relative shrink-0" ref={shareRef}>
        <button
          onClick={() => setShareOpen((o) => !o)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border border-border/60 bg-surface-2 text-text-muted hover:text-text-secondary hover:border-accent/40 transition-all"
        >
          <span aria-hidden="true">↗</span> Share
        </button>
        {shareOpen && (
          <div className="absolute bottom-full mb-2 right-0 bg-surface-2 border border-border/80 rounded-xl p-1.5 shadow-lg flex flex-col gap-0.5 min-w-[150px] z-20">
            <button
              onClick={() => shareVia('twitter')}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-surface-3 text-xs text-text-secondary hover:text-text-primary transition-colors"
            >
              Share on X
            </button>
            <button
              onClick={() => shareVia('linkedin')}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-surface-3 text-xs text-text-secondary hover:text-text-primary transition-colors"
            >
              Share on LinkedIn
            </button>
            <button
              onClick={copyLink}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-surface-3 text-xs text-text-secondary hover:text-text-primary transition-colors"
            >
              {copied ? '✅ Copied!' : '🔗 Copy link'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
