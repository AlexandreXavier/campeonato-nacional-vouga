'use client';

import { useLang } from '../i18n';
import { CONTACT, pageHeroes } from '../content/site';
import { PageHero } from '../components/PageBlocks';
import { ArrowUpRight, BedDouble, Building2, Phone } from '../components/icons';

export function AccommodationPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  const areas = [
    {
      Icon: Building2,
      title: 'Costa Nova · Barra',
      body: pt ? 'Alojamento local e hotéis junto à ria e à praia, a poucos minutos do clube.' : 'Guesthouses and hotels by the lagoon and the beach, minutes from the club.',
    },
    {
      Icon: BedDouble,
      title: 'Ílhavo · Gafanha',
      body: pt ? 'Opções a curta distância de carro, boas para tripulações e famílias.' : 'Options a short drive away, good for crews and families.',
    },
    {
      Icon: Phone,
      title: 'Aveiro',
      body: pt ? 'A maior oferta hoteleira da região, a cerca de 15 minutos. [A CONFIRMAR]' : 'The widest choice in the region, about 15 minutes away. [TBC]',
    },
  ];

  return (
    <div>
      <PageHero
        kicker={pt ? 'Alojamento' : 'Accommodation'}
        title={pt ? 'Alojamento' : 'Accommodation'}
        subtitle={
          pt
            ? 'Onde ficar durante o campeonato. Parcerias com alojamentos: [A CONFIRMAR]'
            : 'Where to stay during the championship. Accommodation partners: [TBC]'
        }
        image={pageHeroes.accommodation}
      />

      <section className="bg-paper py-20">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {areas.map(({ Icon, title, body }) => (
              <div key={title} className="border border-mist p-7">
                <Icon className="h-9 w-9 text-sea" strokeWidth={1.5} />
                <h3 className="mt-4 font-display text-xl text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">{body}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-6 bg-ink px-8 py-10 text-paper sm:flex-row sm:items-center">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-accent">{pt ? 'Precisa de ajuda?' : 'Need help?'}</div>
              <h2 className="mt-2 font-display text-3xl uppercase">{pt ? 'Fale com a organização' : 'Talk to the organisers'}</h2>
              <p className="mt-2 text-sand/75">
                {pt ? 'Ajudamos a encontrar alojamento para tripulações e famílias.' : 'We can help crews and families find somewhere to stay.'}
              </p>
            </div>
            <a
              href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(pt ? 'Alojamento — Nacional Classe Vouga' : 'Accommodation — Vouga Nationals')}`}
              className="inline-flex items-center gap-2 bg-accent px-8 py-4 text-sm uppercase tracking-wide text-abyss hover:bg-paper"
            >
              {pt ? 'Enviar email' : 'Send email'} <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
