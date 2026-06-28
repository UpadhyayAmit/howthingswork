'use client';

import { useEffect, useRef, useState } from 'react';
import { useClerk, useUser } from '@clerk/nextjs';
import { authReturnProps } from '@/lib/auth-return-url';

type Comment = {
  id: number;
  pageSlug: string;
  userId: string;
  userName: string;
  userAvatar: string | null;
  body: string;
  createdAt: string;
};

type Props = {
  slug: string;
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function CommentsSection({ slug }: Props) {
  const { isLoaded, isSignedIn, user } = useUser();
  const { openSignIn } = useClerk();
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/comments?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((data) => setComments(data.comments ?? []))
      .catch(() => setComments([]))
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoaded) return;
    if (!isSignedIn) {
      openSignIn(authReturnProps());
      return;
    }
    if (!body.trim() || submitting) return;

    setSubmitting(true);
    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, body }),
    });

    if (res.ok) {
      const data = await res.json();
      setComments((prev) => [data.comment, ...prev]);
      setBody('');
    }
    setSubmitting(false);
  }

  async function handleDelete(id: number) {
    const res = await fetch(`/api/comments?id=${id}`, { method: 'DELETE' });
    if (res.ok) setComments((prev) => prev.filter((comment) => comment.id !== id));
  }

  return (
    <section className="mt-8 border-t border-border/60 pt-8">
      <h2 className="text-xl font-bold text-text-primary">
        Comments {!loading && <span className="text-base font-medium text-text-muted">({comments.length})</span>}
      </h2>

      <form onSubmit={handleSubmit} className="mt-6">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/60 bg-surface-2 text-sm font-bold text-text-muted">
            {isSignedIn && user?.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.imageUrl} alt={user.fullName ?? ''} className="h-full w-full object-cover" />
            ) : (
              '?'
            )}
          </div>
          <div className="flex-1">
            <textarea
              ref={textareaRef}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onClick={() => {
                if (!isSignedIn) openSignIn(authReturnProps());
              }}
              readOnly={!isSignedIn}
              rows={3}
              maxLength={2000}
              placeholder={isSignedIn ? 'Share a note about this article...' : 'Sign in to join the discussion'}
              className="w-full resize-none rounded-2xl border border-border/60 bg-surface-2 px-4 py-3 text-sm text-text-primary placeholder:text-text-muted outline-none transition focus:border-accent/40 focus:ring-2 focus:ring-accent/20"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting || !body.trim()}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-45"
              >
                <span aria-hidden="true">➤</span>
                {submitting ? 'Posting...' : 'Post comment'}
              </button>
            </div>
          </div>
        </div>
      </form>

      <div className="mt-8 space-y-6">
        {loading ? (
          <p className="text-sm text-text-muted">Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-text-muted">Be the first to comment on this article.</p>
        ) : (
          comments.map((comment) => (
            <article key={comment.id} className="group flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/60 bg-surface-2 text-sm font-bold text-text-muted">
                {comment.userAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={comment.userAvatar} alt={comment.userName} className="h-full w-full object-cover" />
                ) : (
                  comment.userName[0]?.toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-sm font-semibold text-text-primary">{comment.userName}</span>
                  <span className="text-xs text-text-muted">{timeAgo(comment.createdAt)}</span>
                  {isSignedIn && user?.id === comment.userId && (
                    <button
                      type="button"
                      onClick={() => handleDelete(comment.id)}
                      title="Delete comment"
                      className="ml-auto text-text-muted opacity-0 transition hover:text-red-400 group-hover:opacity-100"
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                  )}
                </div>
                <p className="whitespace-pre-wrap text-sm leading-6 text-text-secondary">{comment.body}</p>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
