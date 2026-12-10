'use client';

import { tr, useLang } from '../i18n';
import { EVENT, pageHeroes, programme } from '../content/site';
import { NoticeOfRaceBanner, PageHero, ProgrammeList } from '../components/PageBlocks';
import { TriangleAlert } from '../components/icons';

export function ProgrammePage() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  return (
    <div>
      <PageHero
        kicker={tr(EVENT.dates, lang)}
        title={pt ? 'Programa' : 'Programme'}
        subtitle={
          pt
            ? 'Programa provisório. O programa oficial será publicado no Anúncio de Regata.'
            : 'Provisional programme. The official schedule will be published in the Notice of Race.'
        }
        image={pageHeroes.programme}
      />

      <section className="bg-paper py-14">
        <div className="mx-auto max-w-4xl px-4 lg:px-8">
          <NoticeOfRaceBanner />

          <div className="mt-6 flex items-start gap-3 border-l-4 border-accent-strong bg-sand px-5 py-4">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent-strong" />
            <p className="text-sm text-ink">
              {pt
                ? 'As datas e os horários ainda não estão definidos. O formato abaixo segue o habitual do Campeonato Nacional e será confirmado pela organização. [A CONFIRMAR]'
                : 'Dates and times are not set yet. The format below follows the usual National Championship format and will be confirmed by the organisers. [TBC]'}
            </p>
          </div>

          <div className="mt-10">
            <h2 className="font-display text-2xl uppercase text-ink">{pt ? 'Formato provisório' : 'Provisional format'}</h2>
            <ProgrammeList items={programme} />
          </div>

          <div className="mt-10 border border-mist p-6">
            <h3 className="font-display text-lg uppercase text-ink">{pt ? 'Regatas' : 'Racing'}</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate">
              {pt
                ? 'Número de regatas, percursos e hora do primeiro sinal de partida a definir nas Instruções de Regata. O programa pode ser alterado devido às condições meteorológicas e de maré.'
                : 'Number of races, courses and time of the first warning signal to be set in the Sailing Instructions. The schedule may change due to weather and tide.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
