'use client';

import { useEffect, useState } from 'react';
import { useUser, useClerk } from '@clerk/nextjs';
import { authReturnProps } from '@/lib/auth-return-url';

interface Props {
  slug: string;
}

export function PageFeedback({ slug }: Props) {
  const { isLoaded, isSignedIn } = useUser();
  const { openSignIn } = useClerk();
  const [helpful, setHelpful] = useState(0);
  const [notHelpful, setNotHelpful] = useState(0);
  const [userVote, setUserVote] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/feedback?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((data) => {
        setHelpful(data.helpful ?? 0);
        setNotHelpful(data.notHelpful ?? 0);
        setUserVote(data.userVote ?? null);
        setLoading(false);
      });
  }, [slug]);

  async function vote(v: 1 | -1) {
    if (!isLoaded) return;
    if (!isSignedIn) {
      openSignIn(authReturnProps());
      return;
    }
    if (submitting) return;
    if (userVote === v) return;

    setSubmitting(true);
    const prev = userVote;
    if (prev === 1) setHelpful((n) => n - 1);
    if (prev === -1) setNotHelpful((n) => n - 1);
    setUserVote(v);
    if (v === 1) setHelpful((n) => n + 1);
    else setNotHelpful((n) => n + 1);

    await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, vote: v }),
    });
    setSubmitting(false);
  }

  if (loading) return null;

  const total = helpful + notHelpful;

  return (
    <div className="border-t border-border/60 pt-6 mt-6">
      <p className="text-xs font-medium text-text-muted mb-3 text-center">Was this page helpful?</p>
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => vote(1)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
            userVote === 1
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
              : 'border-border/60 bg-surface-2 text-text-secondary hover:border-accent/40 hover:text-text-primary'
          }`}
        >
          <span aria-hidden="true">👍</span>
          Yes{helpful > 0 ? ` · ${helpful}` : ''}
        </button>

        <button
          onClick={() => vote(-1)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
            userVote === -1
              ? 'bg-red-500/15 border-red-500/40 text-red-400'
              : 'border-border/60 bg-surface-2 text-text-secondary hover:border-accent/40 hover:text-text-primary'
          }`}
        >
          <span aria-hidden="true">👎</span>
          No{notHelpful > 0 ? ` · ${notHelpful}` : ''}
        </button>
      </div>
      {total > 0 && (
        <p className="text-xs text-text-muted text-center mt-2">
          {total} {total === 1 ? 'person' : 'people'} voted
        </p>
      )}
    </div>
  );
}
