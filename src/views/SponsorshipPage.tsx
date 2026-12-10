'use client';

import { useEffect } from 'react';
import { tr, useLang, type Bi } from '../i18n';
import { CONTACT, EVENT, pageHeroes, partners } from '../content/site';
import { PageHero } from '../components/PageBlocks';
import { ArrowUpRight } from '../components/icons';

const h2 = 'font-display text-3xl uppercase tracking-wide sm:text-4xl';
const rule = 'mb-10 mt-4 h-px w-16 bg-accent';

const reasons: { title: Bi; body: Bi }[] = [
  {
    title: { pt: 'Tradição náutica', en: 'Nautical heritage' },
    body: {
      pt: 'Associe a sua marca a uma classe com 80 anos de história e a um património vivo da vela portuguesa.',
      en: 'Associate your brand with a class with 80 years of history and a living part of Portuguese sailing heritage.',
    },
  },
  {
    title: { pt: 'Visibilidade na Ria', en: 'Visibility on the Ria' },
    body: {
      pt: 'Presença no campeonato, na Costa Nova, nos canais digitais da APCV e nas fotografias do evento.',
      en: 'Presence at the championship, in Costa Nova, on the APCV digital channels and in the event photography.',
    },
  },
  {
    title: { pt: 'Comunidade', en: 'Community' },
    body: {
      pt: 'Proximidade com velejadores, proprietários, famílias e entusiastas de todas as idades.',
      en: 'Close contact with sailors, owners, families and enthusiasts of all ages.',
    },
  },
];

const tiers: { name: Bi; body: Bi }[] = [
  { name: { pt: 'Ouro', en: 'Gold' }, body: { pt: 'Máxima visibilidade em todos os suportes do campeonato.', en: 'Maximum visibility across all championship assets.' } },
  { name: { pt: 'Prata', en: 'Silver' }, body: { pt: 'Presença destacada no site, no clube e na entrega de prémios.', en: 'Prominent presence on the website, at the club and at the prize-giving.' } },
  { name: { pt: 'Bronze', en: 'Bronze' }, body: { pt: 'Presença no site e nos suportes do evento.', en: 'Presence on the website and event materials.' } },
  { name: { pt: 'Parceiro', en: 'Partner' }, body: { pt: 'Apoio em produtos ou serviços, à medida.', en: 'Support in products or services, tailor-made.' } },
];

export function SponsorshipPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const subject = encodeURIComponent(`${pt ? 'Patrocínio' : 'Sponsorship'} — Nacional Classe Vouga ${EVENT.edition}`);
  const current = partners.filter((p) => ['gold', 'silver', 'bronze'].includes(p.group));

  useEffect(() => {
    document.title = `${pt ? 'Patrocínio' : 'Sponsorship'} | Campeonato Nacional Classe Vouga ${EVENT.edition}`;
    return () => {
      document.title = `Campeonato Nacional Classe Vouga ${EVENT.edition}`;
    };
  }, [pt]);

  return (
    <div>
      <PageHero
        kicker={pt ? 'Patrocínio' : 'Sponsorship'}
        title={pt ? 'Patrocínio' : 'Sponsorship'}
        subtitle={
          pt
            ? `Apoie o Campeonato Nacional da Classe Vouga ${EVENT.edition} e a vela tradicional portuguesa.`
            : `Support the ${EVENT.edition} Vouga Class National Championship and traditional Portuguese sailing.`
        }
        image={pageHeroes.sponsorship}
      />

      <section className="bg-ink py-20 text-paper">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
          <h2 className={h2}>{pt ? 'Porquê patrocinar' : 'Why sponsor'}</h2>
          <div className={rule} />
          <div className="grid gap-8 md:grid-cols-3">
            {reasons.map((r) => (
              <div key={r.title.en} className="border-t-2 border-accent pt-5">
                <h3 className="font-display text-xl">{tr(r.title, lang)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-sand/75">{tr(r.body, lang)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-paper py-20">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
          <h2 className={`${h2} text-ink`}>{pt ? 'Níveis de patrocínio' : 'Sponsorship levels'}</h2>
          <div className={rule} />
          <div className="grid gap-px bg-mist sm:grid-cols-2 lg:grid-cols-4">
            {tiers.map((tier) => (
              <div key={tier.name.en} className="bg-paper p-7">
                <div className="font-display text-2xl uppercase text-accent-strong">{tr(tier.name, lang)}</div>
                <p className="mt-3 text-sm leading-relaxed text-slate">{tr(tier.body, lang)}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm italic text-slate">
            {pt ? 'Contrapartidas e valores de cada nível: [A CONFIRMAR]' : 'Benefits and amounts for each level: [TBC]'}
          </p>

          {current.length > 0 && (
            <div className="mt-14">
              <h3 className="font-display text-sm uppercase tracking-[0.3em] text-accent-strong">
                {pt ? 'Patrocinadores atuais da APCV' : 'Current APCV sponsors'}
              </h3>
              <div className="mt-6 flex flex-wrap items-center gap-10">
                {current.map((p) => (
                  <img key={p.name} src={p.logo} alt={p.name} title={p.name} className="h-14 w-auto object-contain" loading="lazy" />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section id="contacto" className="scroll-mt-28 bg-abyss py-20 text-paper">
        <div className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center lg:px-8">
          <div>
            <h2 className={h2}>{pt ? 'Vamos conversar' : "Let's talk"}</h2>
            <p className="mt-3 max-w-xl text-sand/75">
              {pt
                ? 'Envie-nos um email e preparamos uma proposta à medida da sua marca.'
                : 'Send us an email and we will put together a proposal tailored to your brand.'}
            </p>
          </div>
          <a
            href={`mailto:${CONTACT.email}?subject=${subject}`}
            className="inline-flex items-center gap-2 bg-accent px-8 py-4 text-sm uppercase tracking-wide text-abyss hover:bg-paper"
          >
            {CONTACT.email} <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    </div>
  );
}
