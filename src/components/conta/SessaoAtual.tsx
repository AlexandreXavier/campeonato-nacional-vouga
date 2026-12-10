'use client';

import { SignOutButton } from '@clerk/nextjs';
import { AuthLoading, Authenticated, Unauthenticated, useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useLang } from '../../i18n';

/** Who is signed in, as the Convex backend sees it (proves the session reaches Convex), with a sign-out button. */
export function SessaoAtual() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  return (
    <div className="max-w-xl bg-paper p-8">
      <AuthLoading>
        <p className="text-slate">{pt ? 'A carregar…' : 'Loading…'}</p>
      </AuthLoading>
      <Authenticated>
        <Conta pt={pt} />
      </Authenticated>
      <Unauthenticated>
        {/* Signed in to Clerk (the proxy let us through) but Convex rejected the token: configuration problem. */}
        <p className="text-slate">
          {pt ? 'O servidor não reconheceu a sessão. Tente sair e entrar de novo.' : 'The server did not recognise the session. Try signing out and in again.'}
        </p>
      </Unauthenticated>
    </div>
  );
}

function Conta({ pt }: { pt: boolean }) {
  const eu = useQuery(api.conta.eu);
  if (eu === undefined) return <p className="text-slate">{pt ? 'A carregar…' : 'Loading…'}</p>;
  return (
    <>
      <div className="text-xs uppercase tracking-[0.3em] text-accent-strong">{pt ? 'Sessão iniciada' : 'Signed in'}</div>
      <p className="mt-3 font-display text-2xl uppercase text-ink">{eu?.nome || eu?.email}</p>
      {eu?.nome && eu.email && <p className="mt-1 text-sm text-slate">{eu.email}</p>}
      <SignOutButton redirectUrl="/">
        <button className="mt-6 inline-flex items-center bg-ink px-8 py-3 text-sm uppercase tracking-wide text-paper transition-colors hover:bg-sea">
          {pt ? 'Sair' : 'Sign out'}
        </button>
      </SignOutButton>
    </>
  );
}
