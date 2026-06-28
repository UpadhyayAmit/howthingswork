'use client';

import { useState } from 'react';

const SUBJECTS = ['Topic suggestion', 'Explanation feedback', 'Bug report', 'Collaboration', 'General inquiry'];

type Status = 'idle' | 'sending' | 'success' | 'error';

export function QuickInquiry() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honey, setHoney] = useState('');
  const [startedAt] = useState(() => Date.now());
  const [status, setStatus] = useState<Status>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setStatus('sending');
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message, _honey: honey, startedAt }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (data.ok) {
        setStatus('success');
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      } else {
        setStatus('error');
        setErrorMsg(data.error ?? 'Something went wrong. Please try again.');
      }
    } catch {
      setStatus('error');
      setErrorMsg('Network error. Please check your connection and try again.');
    }
  }

  const inputClass =
    'w-full rounded-lg border border-border/60 bg-surface-2 px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/40 transition-all';

  if (status === 'success') {
    return (
      <div className="rounded-xl border border-border/60 bg-surface-2 p-6 flex flex-col items-center gap-3 text-center min-h-[160px] justify-center">
        <span className="text-3xl text-emerald-400" aria-hidden="true">✓</span>
        <h3 className="text-base font-bold text-text-primary">Message sent!</h3>
        <p className="text-sm text-text-secondary">Thanks for reaching out. You will also receive a short confirmation email.</p>
        <button onClick={() => setStatus('idle')} className="mt-1 text-xs text-accent underline underline-offset-2 hover:opacity-80">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/60 bg-surface-2 p-5">
      <h3 className="text-base font-bold text-text-primary mb-1">Quick Inquiry</h3>
      <p className="text-xs text-text-secondary mb-4">Fill out the form and I&apos;ll get back to you at connect@howthingswork.live.</p>

      <form onSubmit={handleSend} className="space-y-3">
        <input
          type="text"
          name="_honey"
          value={honey}
          onChange={(e) => setHoney(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute opacity-0 pointer-events-none w-0 h-0"
        />

        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">
            Name <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">
            Email <span className="text-red-400">*</span>
          </label>
          <input
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">
            Subject <span className="text-red-400">*</span>
          </label>
          <select required value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass}>
            <option value="">Select a subject...</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">
            Message <span className="text-red-400">*</span>
            <span className="ml-1 font-normal text-text-muted">{message.length}/3000</span>
          </label>
          <textarea
            required
            maxLength={3000}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What's on your mind?"
            className={`${inputClass} resize-y min-h-[90px]`}
          />
        </div>

        {status === 'error' && (
          <div className="flex items-start gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            <span className="mt-0.5 shrink-0" aria-hidden="true">!</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={status === 'sending'}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm bg-accent text-white hover:opacity-90 transition-opacity disabled:opacity-60"
        >
          {status === 'sending' ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" /> Sending…
            </>
          ) : (
            'Send Message'
          )}
        </button>
      </form>
    </div>
  );
}
