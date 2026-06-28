'use client';

import { useEffect, useState } from 'react';

type ConsentValue = 'essential' | 'analytics';

const STORAGE_KEY = 'howthingswork_cookie_consent';

function loadClarity() {
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;
  if (!clarityId || typeof window === 'undefined' || window.document.getElementById('microsoft-clarity-script')) return;

  window.localStorage.setItem(STORAGE_KEY, 'analytics');

  const script = document.createElement('script');
  script.id = 'microsoft-clarity-script';
  script.async = true;
  script.text = `
    (function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "${clarityId}");
  `;
  document.head.appendChild(script);
}

export default function CookieConsent() {
  const [choice, setChoice] = useState<ConsentValue | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) as ConsentValue | null;
    setChoice(saved);
    if (saved === 'analytics') loadClarity();
  }, []);

  function saveConsent(value: ConsentValue) {
    window.localStorage.setItem(STORAGE_KEY, value);
    setChoice(value);
    if (value === 'analytics') loadClarity();
  }

  if (choice) return null;

  return (
    <div className="fixed inset-x-3 bottom-3 z-[250] mx-auto max-w-3xl rounded-2xl border border-border/70 bg-[#0d1117]/95 p-4 shadow-2xl shadow-black/40 backdrop-blur md:bottom-5 md:p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-text-primary">Cookie preferences</h2>
          <p className="text-xs leading-5 text-text-secondary">
            We use essential cookies for sign-in and preferences. With your permission, we also use basic analytics to improve lessons.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => saveConsent('essential')}
            className="rounded-full border border-border/70 px-4 py-2 text-xs font-semibold text-text-secondary transition hover:border-accent/50 hover:text-text-primary"
          >
            Essential only
          </button>
          <button
            type="button"
            onClick={() => saveConsent('analytics')}
            className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90"
          >
            Allow analytics
          </button>
        </div>
      </div>
    </div>
  );
}
