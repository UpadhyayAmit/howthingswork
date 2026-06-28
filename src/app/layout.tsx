import type { Metadata } from 'next';
import '@/styles/globals.css';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { SITE_URL } from '@/lib/constants';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'How Things Work',
    template: '%s | How Things Work',
  },
  description: 'Visual, interactive explanations of how technologies work under the hood.',
  applicationName: 'How Things Work',
  authors: [{ name: 'Amit Upadhyay', url: 'https://amitupadhyay.com' }],
  creator: 'Amit Upadhyay',
  publisher: 'How Things Work',
  alternates: {
    canonical: SITE_URL,
    types: {
      'application/rss+xml': `${SITE_URL}/rss.xml`,
      'application/atom+xml': `${SITE_URL}/feed.xml`,
    },
  },
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: 'How Things Work',
    description: 'Visual engineering explanations for frameworks, runtimes, cloud systems, and architecture patterns.',
    url: 'https://howthingswork.live',
    siteName: 'How Things Work',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'How Things Work',
    description: 'Visual, interactive explanations of how technologies work under the hood.',
    creator: '@amitupadhyay_ai',
  },
  other: {
    author: 'Amit Upadhyay',
    'author:url': 'https://amitupadhyay.com',
    'creator:site': 'https://aiwisdom.dev',
    'same-as': 'https://amitupadhyay.com, https://aiwisdom.dev',
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': 'https://amitupadhyay.com/#person',
      name: 'Amit Upadhyay',
      url: 'https://amitupadhyay.com',
      sameAs: ['https://aiwisdom.dev'],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'How Things Work',
      url: SITE_URL,
      description: 'Visual, interactive explanations of how technologies work under the hood.',
      creator: { '@id': 'https://amitupadhyay.com/#person' },
      publisher: { '@id': 'https://amitupadhyay.com/#person' },
    },
  ],
};

// Minimal root layout — locale-specific layout lives in [locale]/layout.tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
