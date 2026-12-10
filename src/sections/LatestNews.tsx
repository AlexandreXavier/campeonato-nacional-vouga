'use client';

import Link from 'next/link';
import { tr, useLang } from '../i18n';
import { news } from '../content/site';
import { ArrowRight } from '../components/icons';

export function LatestNews() {
  const { lang, t } = useLang();

  return (
    <section className="bg-paper py-20">
      <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-4xl uppercase text-ink sm:text-5xl">{t('latest_news')}</h2>
          <Link href="/noticias" className="hidden items-center gap-2 text-sm uppercase tracking-wide text-accent-strong hover:text-ink sm:inline-flex">
            {t('all_news')} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {news.slice(0, 3).map((item) => {
            const title = tr(item.title, lang);
            return (
              <Link key={item.slug} href={`/noticias/${item.slug}`} className="group block">
                <div className="aspect-[3/2] overflow-hidden bg-mist">
                  <img
                    src={item.cover}
                    alt={title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="mt-4 text-xs uppercase tracking-widest text-accent-strong">{tr(item.category, lang)}</div>
                <h3 className="mt-2 font-display text-xl leading-snug text-ink group-hover:text-accent-strong">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">{tr(item.excerpt, lang)}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
