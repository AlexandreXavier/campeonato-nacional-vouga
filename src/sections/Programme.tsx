'use client';

import Link from 'next/link';
import { tr, useLang } from '../i18n';
import { programme, programmeTypeLabels } from '../content/site';
import { ArrowRight } from '../components/icons';

export function Programme() {
  const { lang, t } = useLang();
  const pt = lang === 'pt';

  return (
    <section className="bg-ink py-20 text-paper">
      <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-accent">{pt ? 'Programa provisório' : 'Provisional programme'}</div>
            <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl">{pt ? 'Três dias na Ria' : 'Three days on the Ria'}</h2>
          </div>
          <Link href="/programa" className="hidden items-center gap-2 text-sm uppercase tracking-wide text-accent hover:text-paper sm:inline-flex">
            {t('full_programme')} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 divide-y divide-sea/25 border-y border-sea/25">
          {programme.map((item, i) => (
            <div key={i} className="grid grid-cols-[80px_1fr] items-center gap-4 py-4 sm:grid-cols-[120px_1fr_160px]">
              <div className="font-display text-2xl uppercase text-accent">{tr(item.day, lang)}</div>
              <div>{tr(item.title, lang)}</div>
              <div className="hidden text-right text-sm uppercase tracking-wide text-sand/60 sm:block">
                {tr(programmeTypeLabels[item.type], lang)}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-4 text-sm italic text-sand/60">
          {pt ? 'Programa sujeito a confirmação no Anúncio de Regata.' : 'Programme subject to confirmation in the Notice of Race.'}
        </p>

        <Link href="/programa" className="mt-8 inline-flex items-center gap-2 text-sm uppercase tracking-wide text-accent hover:text-paper sm:hidden">
          {t('full_programme')} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
