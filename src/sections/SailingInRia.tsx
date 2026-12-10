'use client';

import Link from 'next/link';
import { useLang } from '../i18n';
import { images } from '../content/site';

export function SailingInRia() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  return (
    <section className="relative overflow-hidden bg-abyss py-24 text-paper">
      <img src={images.homeRia} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" loading="lazy" />
      <div className="absolute inset-0 bg-gradient-to-r from-abyss via-abyss/70 to-transparent" />
      <div className="relative mx-auto max-w-[1400px] px-4 lg:px-8">
        <div className="max-w-xl">
          <div className="text-xs uppercase tracking-[0.3em] text-accent">{pt ? 'Velejar na Ria de Aveiro' : 'Sailing on the Ria de Aveiro'}</div>
          <h2 className="mt-3 font-display text-4xl uppercase leading-tight sm:text-5xl">
            {pt ? 'Ria, palheiros e tradição' : 'Lagoon, striped houses and tradition'}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-sand/85">
            {pt
              ? 'Águas abrigadas, a brisa de verão e a paisagem única da Costa Nova fazem da Ria de Aveiro a casa natural da Classe Vouga. Em terra, há praia, gastronomia da ria e do mar, e Aveiro a poucos minutos.'
              : "Sheltered water, the summer breeze and Costa Nova's unique landscape make the Ria de Aveiro the natural home of the Vouga class. Ashore there are beaches, seafood and Aveiro just minutes away."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/sede" className="bg-accent px-6 py-3 text-sm uppercase tracking-wide text-abyss hover:bg-paper">
              {pt ? 'A sede' : 'The venue'}
            </Link>
            <Link
              href="/logistica"
              className="border border-sand/50 px-6 py-3 text-sm uppercase tracking-wide text-paper hover:border-accent hover:text-accent"
            >
              {pt ? 'Logística' : 'Logistics'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
