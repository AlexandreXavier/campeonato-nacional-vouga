'use client';

import Link from 'next/link';
import { useLang } from '../i18n';
import { CONTACT, pageHeroes } from '../content/site';
import { Bullet, NoticeOfRaceBanner, NumberedHeading, PageHero } from '../components/PageBlocks';
import { ArrowRight, ScrollText, ShieldCheck, UserPlus, Wrench } from '../components/icons';

export function SailorInfoPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  const sections = [
    { id: 'elegibilidade', label: pt ? 'Elegibilidade' : 'Eligibility' },
    { id: 'inscricao', label: pt ? 'Inscrição' : 'Entry' },
    { id: 'regras', label: pt ? 'Regras' : 'Rules' },
    { id: 'seguranca', label: pt ? 'Segurança e seguro' : 'Safety & insurance' },
  ];

  const links = [
    { label: pt ? 'Inscrições' : 'Entries', to: '/inscricoes' },
    { label: pt ? 'A Frota' : 'The Fleet', to: '/frota' },
    { label: pt ? 'Documentos' : 'Documents', to: '/documentos' },
    { label: pt ? 'Resultados' : 'Results', to: '/resultados' },
  ];

  return (
    <div>
      <PageHero
        kicker={pt ? 'Velejadores' : 'Sailors'}
        title={pt ? 'Informação aos velejadores' : 'Sailor information'}
        subtitle={
          pt
            ? 'Resumo prático para tripulações. As regras oficiais constam do Anúncio de Regata e das Instruções de Regata.'
            : 'A practical summary for crews. The official rules are in the Notice of Race and the Sailing Instructions.'
        }
        image={pageHeroes.sailors}
      />

      <div className="sticky top-[57px] z-30 border-y border-mist bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-4 py-2 lg:px-8">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="whitespace-nowrap px-3 py-1.5 text-xs uppercase tracking-wide text-slate hover:text-accent-strong">
              {s.label}
            </a>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-4 py-12 lg:px-8">
        <NoticeOfRaceBanner />

        <section id="elegibilidade" className="scroll-mt-32 pt-14">
          <NumberedHeading icon={ShieldCheck} n="01" title={pt ? 'Elegibilidade' : 'Eligibility'} />
          <ul className="mt-6 max-w-3xl space-y-3 text-slate">
            <Bullet>{pt ? 'Barcos da Classe Vouga, conforme as regras da classe.' : 'Vouga class boats, as per the class rules.'}</Bullet>
            <Bullet>
              {pt
                ? 'Todos os tripulantes com licença desportiva da Federação Portuguesa de Vela válida.'
                : 'All crew members holding a valid Portuguese Sailing Federation licence.'}
            </Bullet>
            <Bullet>
              {pt
                ? 'Critérios de apuramento e número de tripulantes por barco: a definir no Anúncio de Regata. [A CONFIRMAR]'
                : 'Qualification criteria and crew numbers per boat: to be set in the Notice of Race. [TBC]'}
            </Bullet>
          </ul>
        </section>

        <section id="inscricao" className="scroll-mt-32 pt-16">
          <NumberedHeading icon={UserPlus} n="02" title={pt ? 'Inscrição' : 'Entry'} />
          <ul className="mt-6 max-w-3xl space-y-3 text-slate">
            <Bullet>
              {pt ? 'As inscrições abrem com a publicação do Anúncio de Regata.' : 'Entries open when the Notice of Race is published.'}
            </Bullet>
            <Bullet>{pt ? 'Taxa de inscrição e prazos: [A CONFIRMAR]' : 'Entry fee and deadlines: [TBC]'}</Bullet>
            <Bullet>
              {pt ? 'Dúvidas sobre a inscrição: ' : 'Questions about entering: '}
              <a href={`mailto:${CONTACT.email}`} className="text-accent-strong hover:underline">
                {CONTACT.email}
              </a>
            </Bullet>
          </ul>
        </section>

        <section id="regras" className="scroll-mt-32 pt-16">
          <NumberedHeading icon={ScrollText} n="03" title={pt ? 'Regras' : 'Rules'} />
          <div className="mt-6 grid max-w-4xl gap-x-10 gap-y-3 text-slate md:grid-cols-2">
            <Bullet>{pt ? 'Regras de Regata à Vela (RRV) da World Sailing.' : 'World Sailing Racing Rules of Sailing (RRS).'}</Bullet>
            <Bullet>{pt ? 'Regras da Classe Vouga.' : 'Vouga Class Rules.'}</Bullet>
            <Bullet>{pt ? 'Prescrições da Federação Portuguesa de Vela.' : 'Portuguese Sailing Federation prescriptions.'}</Bullet>
            <Bullet>{pt ? 'Anúncio de Regata e Instruções de Regata.' : 'Notice of Race and Sailing Instructions.'}</Bullet>
          </div>
        </section>

        <section id="seguranca" className="scroll-mt-32 pb-4 pt-16">
          <NumberedHeading icon={Wrench} n="04" title={pt ? 'Segurança e seguro' : 'Safety & insurance'} />
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="border border-mist p-6">
              <h3 className="font-display text-xl text-ink">{pt ? 'Segurança' : 'Safety'}</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate">
                <li>{pt ? 'Equipamento de segurança e coletes: conforme o Anúncio de Regata. [A CONFIRMAR]' : 'Safety equipment and buoyancy aids: as per the Notice of Race. [TBC]'}</li>
                <li>{pt ? 'Barcos de apoio: registo obrigatório junto da organização. [A CONFIRMAR]' : 'Support boats: must register with the organisers. [TBC]'}</li>
              </ul>
            </div>
            <div className="border border-mist p-6">
              <h3 className="font-display text-xl text-ink">{pt ? 'Seguro' : 'Insurance'}</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate">
                <li>{pt ? 'Seguro de responsabilidade civil válido para cada barco. Valor mínimo: [A CONFIRMAR]' : 'Valid third-party liability insurance for each boat. Minimum cover: [TBC]'}</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 grid gap-3 bg-ink px-6 py-6 text-paper sm:grid-cols-2 lg:grid-cols-4">
            {links.map((l) => (
              <Link
                key={l.to}
                href={l.to}
                className="flex items-center justify-between gap-2 border border-sand/20 px-4 py-3 text-sm uppercase tracking-wide text-paper hover:border-accent hover:text-accent"
              >
                {l.label} <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            ))}
          </div>
          <p className="mt-6 text-center text-sm">
            <Link href="/faq" className="text-accent-strong hover:underline">
              {pt ? 'Ver perguntas frequentes' : 'See frequently asked questions'} →
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
