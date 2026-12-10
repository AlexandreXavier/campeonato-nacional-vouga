'use client';

import Link from 'next/link';
import { tr, useLang } from '../i18n';
import { EVENT, pageHeroes } from '../content/site';
import { ArrowRight } from '../components/icons';

const outlineBtn =
  'inline-flex items-center gap-2 border border-sand/50 px-6 py-3 text-sm uppercase tracking-wide text-paper transition-colors hover:border-accent hover:text-accent';

export function Hero() {
  const { lang, t } = useLang();
  const pt = lang === 'pt';

  return (
    <section className="relative flex min-h-[100svh] items-center overflow-hidden bg-abyss">
      <img
        src={pageHeroes.home}
        alt={pt ? 'Tripulação de um Vouga a velejar na Ria de Aveiro' : 'A Vouga crew sailing on the Ria de Aveiro'}
        className="animate-slowzoom absolute inset-0 h-full w-full object-cover"
        fetchPriority="high"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-abyss/90 via-abyss/50 to-abyss/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-abyss via-transparent to-abyss/40" />

      <div className="relative mx-auto w-full max-w-[1400px] px-4 pt-24 lg:px-8">
        <div className="animate-rise max-w-4xl">
          <div className="mb-4 flex items-center gap-3 text-accent">
            <span className="h-px w-10 bg-accent" />
            <span className="text-xs uppercase tracking-[0.35em]">{tr(EVENT.place, lang)}</span>
          </div>

          <h1 className="font-display uppercase text-paper">
            <span className="block text-6xl leading-[0.85] sm:text-8xl lg:text-[9rem]">Costa Nova</span>
            <span className="mt-2 block text-2xl leading-tight text-accent sm:text-4xl lg:text-5xl">
              {pt ? 'Campeonato Nacional da Classe Vouga' : 'Vouga Class National Championship'}
            </span>
            <span className="block text-6xl leading-[0.85] sm:text-8xl lg:text-[9rem]">{EVENT.edition}</span>
          </h1>

          <p className="mt-6 text-lg tracking-wide text-sand/90 sm:text-xl">
            {tr(EVENT.dates, lang)} · {tr(EVENT.venue, lang)}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/campeonato"
              className="group inline-flex items-center gap-2 bg-accent px-6 py-3 text-sm uppercase tracking-wide text-abyss transition-colors hover:bg-paper"
            >
              {t('cta_event')} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link href="/inscricoes" className={outlineBtn}>
              {t('cta_register')} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/frota" className={outlineBtn}>
              {t('cta_fleet')} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
