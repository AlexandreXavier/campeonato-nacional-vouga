'use client';

import type { ReactNode } from 'react';
import { SignOutButton } from '@clerk/nextjs';
import { AuthLoading, Authenticated, Unauthenticated } from 'convex/react';
import { useLang } from '../../i18n';

export function ACarregar() {
  const { lang } = useLang();
  return <p className="text-slate">{lang === 'pt' ? 'A carregar…' : 'Loading…'}</p>;
}

/** Renders children once Convex has accepted the Clerk session; explains the failure otherwise. */
export function ComSessaoConvex({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  const pt = lang === 'pt';
  return (
    <>
      <AuthLoading>
        <ACarregar />
      </AuthLoading>
      <Authenticated>{children}</Authenticated>
      <Unauthenticated>
        {/* Signed in to Clerk (the proxy let us through) but Convex rejected the token: configuration problem. */}
        <p className="text-slate">
          {pt ? 'O servidor não reconheceu a sessão. Tente sair e entrar de novo.' : 'The server did not recognise the session. Try signing out and in again.'}
        </p>
      </Unauthenticated>
    </>
  );
}

export function BotaoSair() {
  const { lang } = useLang();
  return (
    <SignOutButton redirectUrl="/">
      <button className="inline-flex items-center bg-ink px-8 py-3 text-sm uppercase tracking-wide text-paper transition-colors hover:bg-sea">
        {lang === 'pt' ? 'Sair' : 'Sign out'}
      </button>
    </SignOutButton>
  );
}
