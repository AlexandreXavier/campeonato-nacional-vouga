'use client';

import { useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useLang } from '../../i18n';
import { ACarregar, BotaoSair, ComSessaoConvex } from './sessao';

/** Who is signed in, as the Convex backend sees it (proves the session reaches Convex), with a sign-out button. */
export function SessaoAtual() {
  return (
    <div className="max-w-xl bg-paper p-8">
      <ComSessaoConvex>
        <Conta />
      </ComSessaoConvex>
    </div>
  );
}

function Conta() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const eu = useQuery(api.conta.eu);
  if (eu === undefined) return <ACarregar />;
  return (
    <>
      <div className="text-xs uppercase tracking-[0.3em] text-accent-strong">{pt ? 'Sessão iniciada' : 'Signed in'}</div>
      <p className="mt-3 font-display text-2xl uppercase text-ink">{eu?.nome || eu?.email}</p>
      {eu?.nome && eu.email && <p className="mt-1 text-sm text-slate">{eu.email}</p>}
      <div className="mt-6">
        <BotaoSair />
      </div>
    </>
  );
}
