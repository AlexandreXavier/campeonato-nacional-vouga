'use client';

import Link from 'next/link';
import { dateLocale, tr, useLang } from '../i18n';
import { news, pageHeroes } from '../content/site';
import { PageHero } from '../components/PageBlocks';

export function NewsPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  return (
    <div>
      <PageHero kicker={pt ? 'Notícias' : 'News'} title={pt ? 'Notícias' : 'News'} image={pageHeroes.news} />

      <section className="bg-paper py-16">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {news.map((item) => (
              <Link key={item.slug} href={`/noticias/${item.slug}`} className="group block">
                <div className="aspect-[3/2] overflow-hidden bg-mist">
                  <img
                    src={item.cover}
                    alt={tr(item.title, lang)}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="mt-4 flex items-center gap-3 text-xs uppercase tracking-widest text-accent-strong">
                  <span>{tr(item.category, lang)}</span>
                  <span className="text-slate">· {new Date(item.date).toLocaleDateString(dateLocale(lang))}</span>
                </div>
                <h2 className="mt-2 font-display text-2xl leading-snug text-ink group-hover:text-accent-strong">{tr(item.title, lang)}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate">{tr(item.excerpt, lang)}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
