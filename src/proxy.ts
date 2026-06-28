import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import createIntlMiddleware from 'next-intl/middleware';
import { type NextRequest, type NextFetchEvent } from 'next/server';
import { NextResponse } from 'next/server';
import { routing } from './i18n/routing';

const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';
const CLERK_CONFIGURED = key.startsWith('pk_') && !key.includes('REPLACE_ME');

const intlMiddleware = createIntlMiddleware(routing);
const isProtectedRoute = createRouteMatcher([]);

const clerkedProxy = clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) await auth.protect();
  return intlMiddleware(req);
});

const clerkApiProxy = clerkMiddleware(() => NextResponse.next());

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const isApiRoute = req.nextUrl.pathname.startsWith('/api/');
  if (!CLERK_CONFIGURED) return isApiRoute ? NextResponse.next() : intlMiddleware(req);
  if (isApiRoute) return clerkApiProxy(req, event);
  return clerkedProxy(req, event);
}

export const config = {
  matcher: [
    '/api/:path*',
    '/',
    '/(en|fr|ja|zh|de|hi|hin)/:path*',
    '/((?!api|_next|_vercel|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|xml|txt|csv|docx?|xlsx?|zip|webmanifest)).*)',
  ],
};
