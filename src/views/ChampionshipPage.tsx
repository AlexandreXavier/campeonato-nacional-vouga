'use client';

import { tr, useLang } from '../i18n';
import { EVENT, images, pageHeroes, season2026 } from '../content/site';
import { PageHero } from '../components/PageBlocks';

export function ChampionshipPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  const organisation = [
    {
      title: pt ? 'Clube organizador' : 'Organising club',
      body: pt
        ? 'Clube de Vela da Costa Nova (CVCN), anfitrião do campeonato na Costa Nova do Prado.'
        : 'Clube de Vela da Costa Nova (CVCN), host of the championship in Costa Nova do Prado.',
    },
    {
      title: pt ? 'Associação de classe' : 'Class association',
      body: pt
        ? 'Associação Portuguesa Classe Vouga (APCV), que promove a classe desde 2005.'
        : 'Associação Portuguesa Classe Vouga (APCV), promoting the class since 2005.',
    },
    {
      title: pt ? 'Federação' : 'Federation',
      body: pt
        ? 'Prova do calendário nacional, sob a égide da Federação Portuguesa de Vela. [A CONFIRMAR]'
        : 'Part of the national calendar, under the Portuguese Sailing Federation. [TBC]',
    },
  ];

  return (
    <div>
      <PageHero
        kicker={`Nacional ${EVENT.edition}`}
        title={pt ? 'O Campeonato' : 'The Championship'}
        subtitle={
          pt
            ? `O título nacional da Classe Vouga, em ${EVENT.edition}, na Ria de Aveiro.`
            : `The Vouga class national title, in ${EVENT.edition}, on the Ria de Aveiro.`
        }
        image={pageHeroes.championship}
      />

      <section className="bg-paper py-20">
        <div className="mx-auto max-w-3xl px-4 lg:px-8">
          <p className="text-xl leading-relaxed text-ink">
            {pt
              ? 'O Campeonato Nacional reúne todos os anos as melhores tripulações da Classe Vouga, uma das classes mais tradicionais da vela em Portugal, com forte presença em águas interiores como a Ria de Aveiro.'
              : 'Every year the National Championship brings together the best crews of the Vouga class, one of the most traditional sailing classes in Portugal, with a strong presence on inland waters such as the Ria de Aveiro.'}
          </p>
          <p className="mt-6 leading-relaxed text-slate">
            {pt
              ? 'A classe surgiu há 80 anos e é reconhecida pelo seu desenho clássico e pela sua elegância. Hoje conta com 29 embarcações registadas, de barcos históricos dos anos 40 a unidades construídas nos últimos anos.'
              : 'The class appeared 80 years ago and is known for its classic design and elegance. Today it has 29 registered boats, from historic boats of the 1940s to units built in recent years.'}
          </p>
        </div>
      </section>

      <section id="classe" className="scroll-mt-24 bg-sand py-20">
        <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-4 lg:grid-cols-2 lg:px-8">
          <img src={images.championship} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-accent-strong">{pt ? 'Temporada 2026' : '2026 season'}</div>
            <h2 className="mt-3 font-display text-4xl uppercase text-ink">{pt ? 'O caminho até ao Nacional' : 'The road to the Nationals'}</h2>
            <p className="mt-5 leading-relaxed text-slate">
              {pt
                ? 'Em 2026 o Nacional fechou uma temporada de provas na Ria de Aveiro. O calendário de 2027 será publicado pela APCV.'
                : 'In 2026 the Nationals closed a season of racing on the Ria de Aveiro. The 2027 calendar will be published by the APCV.'}
            </p>
            <div className="mt-6 border-t border-mist">
              {season2026.map((e) => (
                <div key={e.title.en} className="grid grid-cols-[150px_1fr] gap-4 border-b border-mist py-3 text-sm">
                  <span className="font-display uppercase text-accent-strong">{tr(e.date, lang)}</span>
                  <span className="text-ink">{tr(e.title, lang)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="organizacao" className="scroll-mt-24 bg-ink py-20 text-paper">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
          <div className="text-xs uppercase tracking-[0.3em] text-accent">{pt ? 'Organização' : 'Organisation'}</div>
          <h2 className="mt-3 font-display text-4xl uppercase">{pt ? 'Quem faz o campeonato' : 'Who makes the event possible'}</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {organisation.map((item) => (
              <div key={item.title} className="border-t-2 border-accent pt-5">
                <h3 className="font-display text-xl">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-sand/75">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
