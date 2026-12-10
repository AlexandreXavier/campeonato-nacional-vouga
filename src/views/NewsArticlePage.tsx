'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { dateLocale, tr, useLang } from '../i18n';
import { news } from '../content/site';
import { ArrowLeft } from '../components/icons';

export function NewsArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t } = useLang();
  const pt = lang === 'pt';
  const item = news.find((n) => n.slug === slug);

  if (!item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-40 text-center">
        <p className="text-slate">{pt ? 'Notícia não encontrada.' : 'Article not found.'}</p>
        <Link href="/noticias" className="mt-4 inline-block text-accent-strong hover:underline">
          {t('all_news')}
        </Link>
      </div>
    );
  }

  return (
    <article>
      <div className="relative flex min-h-[60vh] items-end overflow-hidden bg-abyss pt-24">
        <img src={item.cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/50 to-transparent" />
        <div className="relative mx-auto w-full max-w-3xl px-4 pb-12 lg:px-8">
          <div className="mb-3 flex items-center gap-3 text-xs uppercase tracking-widest text-accent">
            <span>{tr(item.category, lang)}</span>
            <span className="text-sand/70">· {new Date(item.date).toLocaleDateString(dateLocale(lang))}</span>
          </div>
          <h1 className="font-display text-4xl uppercase leading-tight text-paper sm:text-5xl">{tr(item.title, lang)}</h1>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-16 lg:px-8">
        <Link href="/noticias" className="mb-8 inline-flex items-center gap-2 text-sm uppercase tracking-wide text-accent-strong hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> {t('all_news')}
        </Link>
        <p className="text-xl leading-relaxed text-ink">{tr(item.excerpt, lang)}</p>
        <div className="mt-6 space-y-4 leading-relaxed text-slate">
          {item.body[lang].map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        {item.slug === 'nacional-2026-costa-nova' && (
          <Link href="/galeria" className="mt-8 inline-block bg-ink px-6 py-3 text-sm uppercase tracking-wide text-paper hover:bg-sea">
            {pt ? 'Ver a galeria' : 'See the gallery'}
          </Link>
        )}
      </div>
    </article>
  );
}
