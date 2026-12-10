'use client';

import Link from 'next/link';
import { useLang } from '../i18n';
import { fleet, pageHeroes } from '../content/site';
import { PageHero } from '../components/PageBlocks';
import { ArrowRight } from '../components/icons';

const th = 'px-4 py-3 font-display uppercase tracking-wide';

export function FleetPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const builders = [...new Set(fleet.map((b) => b.builder))];

  return (
    <div>
      <PageHero
        kicker={pt ? 'Classe Vouga' : 'Vouga class'}
        title={pt ? 'A Frota' : 'The Fleet'}
        subtitle={
          pt
            ? 'Os Vougas da classe, de 1942 aos dias de hoje.'
            : 'The boats of the class, from 1942 to the present day.'
        }
        image={pageHeroes.fleet}
      />

      <section className="bg-paper py-16">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="font-display text-3xl uppercase text-ink">{pt ? 'Um barco, oito décadas' : 'One boat, eight decades'}</h2>
              <p className="mt-4 leading-relaxed text-slate">
                {pt
                  ? 'A Classe Vouga conta com 29 embarcações registadas na APCV. Na lista estão os barcos publicados pela associação, com o número de vela, o estaleiro ou tipo de construção e o ano.'
                  : 'The Vouga class has 29 boats registered with the APCV. Listed here are the boats published by the association, with sail number, builder or build type, and year.'}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {builders.map((b) => (
                  <span key={b} className="bg-sand px-3 py-1 text-xs uppercase tracking-wider text-ink">
                    {b} · {fleet.filter((x) => x.builder === b).length}
                  </span>
                ))}
              </div>
              <Link
                href="/inscricoes"
                className="mt-8 inline-flex items-center gap-2 bg-ink px-6 py-3 text-sm uppercase tracking-wide text-paper hover:bg-sea"
              >
                {pt ? 'Inscrições' : 'Entries'} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="overflow-x-auto border border-mist">
              <table className="w-full text-left text-sm">
                <thead className="bg-ink text-paper">
                  <tr>
                    <th className={th}>{pt ? 'N.º de vela' : 'Sail no.'}</th>
                    <th className={th}>{pt ? 'Barco' : 'Boat'}</th>
                    <th className={th}>{pt ? 'Tipo' : 'Type'}</th>
                    <th className={`${th} text-right`}>{pt ? 'Ano' : 'Year'}</th>
                  </tr>
                </thead>
                <tbody>
                  {fleet.map((b) => (
                    <tr key={b.sail} className="border-t border-mist odd:bg-sand/50">
                      <td className="px-4 py-3 font-display tabular-nums text-accent-strong">{b.sail}</td>
                      <td className="px-4 py-3 text-ink">{b.name}</td>
                      <td className="px-4 py-3 text-slate">{b.builder}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate">{b.year ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="mt-6 text-xs text-slate">
            {pt ? 'Fonte: Associação Portuguesa Classe Vouga (classevouga.pt).' : 'Source: Associação Portuguesa Classe Vouga (classevouga.pt).'}
          </p>
        </div>
      </section>
    </div>
  );
}
