'use client';

import { Link } from '@/i18n/navigation';

const LEARN_LINKS = [
  { href: '/react', label: 'React' },
  { href: '/javascript', label: 'JavaScript' },
  { href: '/csharp-clr', label: 'C# / CLR' },
  { href: '/aspnet-core', label: 'ASP.NET Core' },
  { href: '/azure', label: 'Azure Cloud' },
] as const;

const RESOURCE_LINKS = [
  { href: '/', label: 'Knowledge map' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Use' },
] as const;

const SUPPORT_LINKS = [
  { href: '/about', label: 'About How Things Work' },
  { href: '/about#enquiry', label: 'General enquiry' },
] as const;

function FooterLink({ href, label }: { href: string; label: string }) {
  if (href.startsWith('mailto:')) {
    return (
      <a href={href} className="text-sm text-text-secondary transition hover:text-text-primary">
        {label}
      </a>
    );
  }

  return (
    <Link href={href} className="text-sm text-text-secondary transition hover:text-text-primary">
      {label}
    </Link>
  );
}

export default function SharedFooter() {
  return (
    <footer className="relative shrink-0 border-t border-border/50 bg-[#080c14]">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid gap-10 text-center md:grid-cols-[1.4fr_1fr_1fr_1fr] md:text-left">
          <div className="flex flex-col items-center md:items-start">
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-[#2d3748] bg-[#1a2234] font-black">
                <span className="text-[#3b82f6]">H</span>
                <span className="text-[#a855f7]">T</span>
              </div>
              <div>
                <div className="text-base font-bold text-text-primary">How Things Work</div>
                <div className="text-xs text-text-muted">Visual engineering explanations</div>
              </div>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-text-secondary">
              Interactive explanations for engineers who want to see systems, frameworks, and runtime behavior instead of only reading definitions.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
              <span className="rounded-full border border-border/60 bg-surface-2 px-3 py-1 text-xs text-text-secondary">howthingswork.live</span>
              <span className="rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">Built for clarity</span>
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted">Learn</h2>
            <div className="flex flex-col items-center gap-3 md:items-start">
              {LEARN_LINKS.map((link) => (
                <FooterLink key={link.href} {...link} />
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted">Resources</h2>
            <div className="flex flex-col items-center gap-3 md:items-start">
              {RESOURCE_LINKS.map((link) => (
                <FooterLink key={link.href} {...link} />
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-text-muted">Support</h2>
            <div className="flex flex-col items-center gap-3 md:items-start">
              {SUPPORT_LINKS.map((link) => (
                <FooterLink key={link.href} {...link} />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center gap-4 border-t border-border/50 pt-6 text-center text-sm text-text-muted md:flex-row md:items-center md:justify-between md:text-left">
          <p>© {new Date().getFullYear()} How Things Work. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-5 md:justify-start">
            <FooterLink href="/about" label="About" />
            <FooterLink href="/privacy" label="Privacy Policy" />
            <FooterLink href="/terms" label="Terms of Use" />
          </div>
        </div>
      </div>
    </footer>
  );
}
