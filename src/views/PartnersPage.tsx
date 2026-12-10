'use client';

import Link from 'next/link';
import { tr, useLang } from '../i18n';
import { pageHeroes, partnerGroupLabels, partnerGroupOrder, partners } from '../content/site';
import { PageHero } from '../components/PageBlocks';

export function PartnersPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  return (
    <div>
      <PageHero kicker={pt ? 'Parceiros' : 'Partners'} title={pt ? 'Parceiros' : 'Partners'} image={pageHeroes.partners} />

      <section className="bg-paper py-16">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
          {partnerGroupOrder.map((group) => {
            const list = partners.filter((p) => p.group === group);
            if (list.length === 0) return null;
            return (
              <div key={group} className="mb-14">
                <h2 className="mb-6 font-display text-sm uppercase tracking-[0.3em] text-accent-strong">{tr(partnerGroupLabels[group], lang)}</h2>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {list.map((p) => {
                    const tile = (
                      <div className="flex h-36 items-center justify-center border border-mist bg-paper p-6 transition-colors hover:border-accent hover:bg-sand">
                        <img src={p.logo} alt={p.name} title={p.name} className="max-h-20 max-w-full object-contain" loading="lazy" />
                      </div>
                    );
                    return p.url ? (
                      <a key={p.name} href={p.url} target="_blank" rel="noreferrer">
                        {tile}
                      </a>
                    ) : (
                      <div key={p.name}>{tile}</div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-col items-start justify-between gap-4 border-l-4 border-accent bg-sand px-8 py-8 sm:flex-row sm:items-center">
            <p className="text-ink">
              {pt ? 'Quer associar a sua marca ao Nacional da Classe Vouga?' : 'Would you like to associate your brand with the Vouga Nationals?'}
            </p>
            <Link href="/patrocinio" className="bg-ink px-6 py-3 text-sm uppercase tracking-wide text-paper hover:bg-sea">
              {pt ? 'Torne-se patrocinador' : 'Become a sponsor'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
