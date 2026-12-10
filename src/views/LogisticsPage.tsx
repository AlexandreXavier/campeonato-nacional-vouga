'use client';

import { useLang } from '../i18n';
import { pageHeroes } from '../content/site';
import { NoticeOfRaceBanner, PageHero } from '../components/PageBlocks';
import { Anchor, Car, Container, Plane, Wrench } from '../components/icons';

export function LogisticsPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  const topics = [
    {
      id: 'como-chegar',
      Icon: Plane,
      title: pt ? 'Como chegar à Costa Nova' : 'Getting to Costa Nova',
      body: pt
        ? 'De carro: A25 (saída Ílhavo/Gafanha) ou A17, seguindo depois para a Costa Nova. De comboio: estação de Aveiro, com ligação por autocarro ou táxi. De avião: Aeroporto Francisco Sá Carneiro, no Porto. [A CONFIRMAR]'
        : 'By car: A25 (Ílhavo/Gafanha exit) or A17, then on to Costa Nova. By train: Aveiro station, then bus or taxi. By air: Francisco Sá Carneiro Airport, Porto. [TBC]',
    },
    {
      id: 'grua',
      Icon: Container,
      title: pt ? 'Rampa e grua' : 'Slipway & crane',
      body: pt
        ? 'Condições de rampa, grua e horários para colocação dos barcos na água: [A CONFIRMAR]'
        : 'Slipway, crane and launch times: [TBC]',
    },
    {
      id: 'apoio-tecnico',
      Icon: Wrench,
      title: pt ? 'Apoio técnico' : 'Technical support',
      body: pt ? 'Apoio técnico e reparações durante o campeonato: [A CONFIRMAR]' : 'Technical support and repairs during the championship: [TBC]',
    },
    {
      id: 'estacionamento',
      Icon: Car,
      title: pt ? 'Estacionamento e atrelados' : 'Parking & trailers',
      body: pt ? 'Zonas de estacionamento de carros e atrelados: [A CONFIRMAR]' : 'Car and trailer parking areas: [TBC]',
    },
  ];

  return (
    <div>
      <PageHero
        kicker={pt ? 'Logística' : 'Logistics'}
        title={pt ? 'Logística' : 'Logistics'}
        subtitle={pt ? 'O que as tripulações precisam para chegar e velejar.' : 'What crews need to arrive and race.'}
        image={pageHeroes.logistics}
      />

      <section className="bg-paper py-14">
        <div className="mx-auto max-w-4xl px-4 lg:px-8">
          <NoticeOfRaceBanner />

          <div id="parque-de-barcos" className="scroll-mt-24 pt-10">
            <div className="flex items-start gap-6">
              <Anchor className="h-10 w-10 shrink-0 text-sea" strokeWidth={1.5} />
              <div>
                <h2 className="font-display text-3xl uppercase text-ink">{pt ? 'Parque de barcos' : 'Boat park'}</h2>
                <p className="mt-3 leading-relaxed text-slate">
                  {pt
                    ? 'Os barcos ficam no Clube de Vela da Costa Nova durante o campeonato. Datas de chegada, lugares e regras de acesso serão publicados mais perto do evento. [A CONFIRMAR]'
                    : 'Boats stay at the Clube de Vela da Costa Nova during the championship. Arrival dates, spaces and access rules will be published closer to the event. [TBC]'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8">
            {topics.map(({ id, Icon, title, body }) => (
              <div key={id} id={id} className="flex scroll-mt-24 items-start gap-6 border-t border-mist py-8">
                <Icon className="h-10 w-10 shrink-0 text-sea" strokeWidth={1.5} />
                <div>
                  <h2 className="font-display text-2xl text-ink">{title}</h2>
                  <p className="mt-2 leading-relaxed text-slate">{body}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-8 text-sm italic text-slate">
            {pt
              ? 'A informação logística detalhada será publicada à medida que o evento se aproxima.'
              : 'Detailed logistics information will be published as the event approaches.'}
          </p>
        </div>
      </section>
    </div>
  );
}
