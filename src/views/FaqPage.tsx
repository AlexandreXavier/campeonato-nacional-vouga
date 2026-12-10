'use client';

import { useState } from 'react';
import { tr, useLang } from '../i18n';
import { faqs, pageHeroes } from '../content/site';
import { NoticeOfRaceBanner, PageHero } from '../components/PageBlocks';
import { ChevronDown } from '../components/icons';

export function FaqPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div>
      <PageHero kicker="FAQ" title={pt ? 'Perguntas frequentes' : 'Frequently Asked Questions'} image={pageHeroes.faq} />

      <section className="bg-paper py-14">
        <div className="mx-auto max-w-3xl px-4 lg:px-8">
          <NoticeOfRaceBanner />

          <div className="mt-8 border-t border-mist">
            {faqs.map((faq, i) => {
              const open = openIndex === i;
              return (
                <div key={faq.q.en} className="border-b border-mist">
                  <button
                    onClick={() => setOpenIndex(open ? null : i)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className="font-display text-lg text-ink">{tr(faq.q, lang)}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-accent-strong transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && <p className="pb-6 leading-relaxed text-slate">{tr(faq.a, lang)}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
