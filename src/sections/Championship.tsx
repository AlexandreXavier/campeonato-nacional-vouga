'use client';

import Link from 'next/link';
import { useLang } from '../i18n';
import { EVENT, images } from '../content/site';
import { ArrowRight } from '../components/icons';

export function Championship() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  return (
    <section className="bg-paper py-20">
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-4 lg:grid-cols-2 lg:px-8">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-accent-strong">{pt ? 'O Campeonato' : 'The Championship'}</div>
          <h2 className="mt-3 font-display text-4xl uppercase leading-tight text-ink sm:text-5xl">
            {pt ? 'O maior desafio da vela tradicional' : 'The greatest challenge in traditional sailing'}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate">
            {pt
              ? `O Campeonato Nacional da Classe Vouga ${EVENT.edition} volta à Ria de Aveiro, com base no Clube de Vela da Costa Nova. É o ponto alto da temporada de uma das classes mais tradicionais da vela portuguesa.`
              : `The ${EVENT.edition} Vouga Class National Championship returns to the Ria de Aveiro, based at the Clube de Vela da Costa Nova. It is the highlight of the season for one of the most traditional classes in Portuguese sailing.`}
          </p>
          <p className="mt-4 leading-relaxed text-slate">
            {pt
              ? 'Barcos com mais de oitenta anos e unidades construídas há poucos anos disputam o título na mesma linha de partida, entre a Costa Nova e a Barra.'
              : 'Boats more than eighty years old and recently built ones race for the title on the same start line, between Costa Nova and Barra.'}
          </p>
          <Link
            href="/campeonato"
            className="mt-8 inline-flex items-center gap-2 border-b-2 border-accent pb-1 uppercase tracking-wide text-ink hover:text-accent-strong"
          >
            {pt ? 'Sobre o campeonato' : 'About the championship'} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative">
          <img src={images.homeBoats} alt={pt ? 'Vouga a velejar' : 'Vouga sailing'} className="aspect-[4/3] w-full object-cover" loading="lazy" />
          <div className="absolute -bottom-5 -left-5 hidden bg-accent px-6 py-4 font-display text-abyss sm:block">
            <div className="text-3xl">{EVENT.edition}</div>
            <div className="text-xs uppercase tracking-widest">Costa Nova · Portugal</div>
          </div>
        </div>
      </div>
    </section>
  );
}
