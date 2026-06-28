'use client';

import { useAuth, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import { authReturnProps, getAuthReturnUrl } from '@/lib/auth-return-url';

export function NavBarAuth({ mobile = false }: { mobile?: boolean }) {
  const { isLoaded, isSignedIn } = useAuth();
  const returnUrl = getAuthReturnUrl();

  if (isLoaded && isSignedIn) {
    return <UserButton appearance={{ elements: { avatarBox: mobile ? 'w-9 h-9' : 'w-7 h-7' } }} />;
  }

  return (
    <div className={`flex items-center gap-2 ${mobile ? 'flex-col w-full' : ''}`}>
      <SignInButton mode="modal" {...authReturnProps(returnUrl)}>
        <button
          className={`rounded-full border border-border/60 px-3 py-1 text-xs font-medium text-text-secondary transition-colors hover:border-accent/50 hover:text-text-primary ${
            mobile ? 'h-12 w-full px-5 text-center text-sm' : ''
          }`}
        >
          Sign in
        </button>
      </SignInButton>
      <SignUpButton mode="modal" {...authReturnProps(returnUrl)}>
        <button
          className={`rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90 ${
            mobile ? 'h-12 w-full px-5 text-center text-sm' : ''
          }`}
        >
          Sign up free
        </button>
      </SignUpButton>
    </div>
  );
}
