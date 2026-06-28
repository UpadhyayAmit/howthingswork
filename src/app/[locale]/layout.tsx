import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getMessages } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import ThemeProvider from '../_components/ThemeProvider';
import Sidebar from '../_components/Sidebar';
import LocaleSwitcher from '../_components/LocaleSwitcher';
import ResizableLayout from '../_components/ResizableLayout';
import SharedFooter from '../_components/SharedFooter';
import { NavBarAuth } from '../_components/NavBarAuth';
import ArticleEngagement from '../_components/ArticleEngagement';
import CookieConsent from '../_components/CookieConsent';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: {
    default: 'How Things Work',
    template: '%s | How Things Work',
  },
  description: 'Visual, interactive explanations of how technologies work under the hood.',
};

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages();

  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorBackground: '#111827',
          colorPrimary: '#a855f7',
          colorDanger: '#ef4444',
          borderRadius: '1rem',
        },
        elements: {
          modalBackdrop: 'bg-black/75 backdrop-blur-sm',
          cardBox: 'bg-[#111827] border border-white/10 shadow-2xl shadow-black/50',
          card: 'bg-[#111827] text-slate-100',
          headerTitle: 'text-slate-100',
          headerSubtitle: 'text-slate-400',
          socialButtonsBlockButton: 'bg-[#171b24] border border-white/10 text-slate-200 hover:bg-[#1f2937]',
          dividerLine: 'bg-white/10',
          dividerText: 'text-slate-400',
          formFieldLabel: 'text-slate-100',
          formFieldInput: 'bg-[#171b24] border-white/10 text-slate-100 placeholder:text-slate-500',
          formButtonPrimary: 'bg-purple-600 hover:bg-purple-500 text-white',
          footer: 'bg-[#171b24] border-white/10',
          footerActionText: 'text-purple-300 hover:text-purple-200',
          identityPreviewText: 'text-slate-100',
          identityPreviewEditButton: 'text-purple-300',
        },
      }}
    >
      <NextIntlClientProvider locale={locale} messages={messages}>
        <ThemeProvider>
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <ResizableLayout sidebar={<Sidebar />}>
              {/* Floating top controls - Responsive Positioning */}
              <div className="absolute top-4 right-4 lg:right-10 z-[100] hidden items-center gap-3 lg:flex">
                <NavBarAuth />
                <LocaleSwitcher />
              </div>

              <main className="flex-1 flex flex-col relative overflow-hidden h-full">
                <div className="flex-1 overflow-y-auto w-full">
                  <div className="flex flex-col min-h-full">
                    <div className="flex-1 p-4 pb-6 lg:p-10 lg:pb-8 w-full max-w-[100vw] overflow-x-hidden">
                      {children}
                      <ArticleEngagement />
                    </div>
                    <SharedFooter />
                  </div>
                </div>
              </main>
              <CookieConsent />
            </ResizableLayout>
          </div>
        </ThemeProvider>
      </NextIntlClientProvider>
    </ClerkProvider>
  );
}
