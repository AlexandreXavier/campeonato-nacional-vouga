'use client';

import Link from 'next/link';
import { useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { tr, useLang, type Bi } from '../../i18n';
import { ACarregar, BotaoSair, ComSessaoConvex } from './sessao';

type Seccao = { titulo: Bi; descricao: Bi; href?: string };

/** Panel sections. Each later task gives its section an href when the page exists. */
const SECCOES: Seccao[] = [
  { titulo: { pt: 'Eventos', en: 'Events' }, descricao: { pt: 'Datas, local, período de inscrições e tripulação mínima e máxima.', en: 'Dates, venue, entry period and minimum and maximum crew.' } },
  { titulo: { pt: 'Frota', en: 'Fleet' }, descricao: { pt: 'Barcos da classe e barcos não listados à espera de decisão.', en: 'Class boats and unlisted boats awaiting a decision.' } },
  { titulo: { pt: 'Inscrições', en: 'Entries' }, descricao: { pt: 'Aceitar e recusar inscrições e exportar a lista.', en: 'Accept and refuse entries and export the list.' } },
  { titulo: { pt: 'Documentos e resultados', en: 'Documents and results' }, descricao: { pt: 'Anúncio de Regata, Instruções de Regata e resultados em PDF.', en: 'Notice of Race, Sailing Instructions and results as PDF.' } },
  { titulo: { pt: 'Programa', en: 'Programme' }, descricao: { pt: 'Programa do Evento, dia a dia.', en: 'Event programme, day by day.' } },
  { titulo: { pt: 'Notícias', en: 'News' }, descricao: { pt: 'Notícias da APCV no site.', en: 'APCV news on the site.' } },
];

export function PainelAdmin() {
  return (
    <ComSessaoConvex>
      <Painel />
    </ComSessaoConvex>
  );
}

function Painel() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const organizador = useQuery(api.organizadores.souOrganizador);
  const eu = useQuery(api.conta.eu);
  if (organizador === undefined || eu === undefined) return <ACarregar />;

  if (!organizador) {
    return (
      <div className="max-w-xl bg-paper p-8">
        <div className="text-xs uppercase tracking-[0.3em] text-accent-strong">{pt ? 'Acesso reservado' : 'Restricted access'}</div>
        <p className="mt-3 font-display text-2xl uppercase text-ink">{pt ? 'Esta conta não é de Organizador' : 'This account is not an organiser'}</p>
        <p className="mt-3 leading-relaxed text-slate">
          {pt
            ? `O painel é só para a equipa da APCV. Entrou como ${eu?.email ?? '—'}. Se faz parte da organização, peça a permissão à APCV.`
            : `The dashboard is for the APCV team only. You are signed in as ${eu?.email ?? '—'}. If you are part of the organisation, ask the APCV for access.`}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <BotaoSair />
          <Link href="/inscricoes" className="inline-flex items-center border border-ink px-8 py-3 text-sm uppercase tracking-wide text-ink transition-colors hover:bg-ink hover:text-paper">
            {pt ? 'Inscrições' : 'Entries'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-slate">
          {pt ? 'Sessão de Organizador: ' : 'Signed in as organiser: '}
          <span className="text-ink">{eu?.email}</span>
        </p>
        <BotaoSair />
      </div>

      <nav aria-label={pt ? 'Secções do painel' : 'Dashboard sections'}>
        <ul className="grid gap-px bg-mist sm:grid-cols-2 lg:grid-cols-3">
          {SECCOES.map((s) => {
            const corpo = (
              <>
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-2xl uppercase text-ink">{tr(s.titulo, lang)}</h2>
                  {!s.href && <span className="text-xs uppercase tracking-[0.2em] text-slate">{pt ? 'Em breve' : 'Soon'}</span>}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate">{tr(s.descricao, lang)}</p>
              </>
            );
            return (
              <li key={s.titulo.pt} className="bg-paper">
                {s.href ? (
                  <Link href={s.href} className="block h-full p-6 transition-colors hover:bg-sand">{corpo}</Link>
                ) : (
                  <div className="h-full p-6 opacity-70">{corpo}</div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <Organizadores />
    </div>
  );
}

function Organizadores() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const emails = useQuery(api.organizadores.listar);
  return (
    <section>
      <h2 className="font-display text-2xl uppercase text-ink">{pt ? 'Organizadores' : 'Organisers'}</h2>
      <p className="mt-2 text-sm text-slate">
        {pt ? 'A permissão é dada e retirada pela consola do Convex (ver README).' : 'Access is granted and removed from the Convex console (see README).'}
      </p>
      {emails === undefined ? (
        <div className="mt-4"><ACarregar /></div>
      ) : (
        <ul className="mt-4 divide-y divide-mist bg-paper">
          {emails.map((e) => (
            <li key={e} className="px-6 py-3 text-sm text-ink">{e}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
