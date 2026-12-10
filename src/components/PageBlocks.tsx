'use client';

import type { ComponentType, ReactNode, SVGProps } from 'react';
import Link from 'next/link';
import { tr, useLang } from '../i18n';
import { programmeTypeClasses, programmeTypeLabels, type ProgrammeItem } from '../content/site';
import { ArrowRight, FileText } from './icons';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/** Inner-page hero: photo at 55% under a navy gradient, title bottom-left. */
export function PageHero({ kicker, title, subtitle, image }: { kicker?: string; title: string; subtitle?: string; image: string }) {
  return (
    <section className="relative flex min-h-[52vh] items-end overflow-hidden bg-abyss pt-24">
      <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55" loading="eager" />
      <div className="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/50 to-abyss/20" />
      <div className="relative mx-auto w-full max-w-[1400px] px-4 pb-12 lg:px-8">
        {kicker && <div className="mb-3 text-xs uppercase tracking-[0.3em] text-accent">{kicker}</div>}
        <h1 className="font-display text-5xl uppercase leading-[0.95] text-paper sm:text-6xl lg:text-7xl">{title}</h1>
        {subtitle && <p className="mt-4 max-w-2xl text-lg text-sand/85">{subtitle}</p>}
      </div>
    </section>
  );
}

/** "Summary only — the Notice of Race prevails" banner, linking to the official documents page. */
export function NoticeOfRaceBanner({ compact = false }: { compact?: boolean }) {
  const { lang } = useLang();
  const pt = lang === 'pt';
  return (
    <div
      className={`flex flex-col gap-3 border-l-4 border-accent bg-sand px-5 sm:flex-row sm:items-center sm:justify-between ${
        compact ? 'py-3' : 'py-5'
      }`}
    >
      <p className="text-sm text-ink">
        {pt
          ? 'Resumo informativo. O Anúncio de Regata oficial prevalece em qualquer questão regulamentar.'
          : 'Summary for guidance only. The official Notice of Race prevails on any regulatory matter.'}
      </p>
      <Link
        href="/documentos"
        className="inline-flex shrink-0 items-center gap-2 bg-ink px-4 py-2 text-xs uppercase tracking-wide text-paper hover:bg-sea"
      >
        <FileText className="h-4 w-4" /> {pt ? 'Anúncio de Regata' : 'Notice of Race'} <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

/** Numbered section heading with icon. */
export function NumberedHeading({ icon: Icon, n, title }: { icon: Icon; n: string; title: string }) {
  return (
    <div className="flex items-center gap-4">
      <span className="font-display text-2xl text-accent-strong">{n}</span>
      <Icon className="h-7 w-7 text-sea" strokeWidth={1.5} />
      <h2 className="font-display text-3xl uppercase text-ink sm:text-4xl">{title}</h2>
    </div>
  );
}

/** Square green bullet list item. */
export function Bullet({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-3 leading-relaxed">
      <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-accent" />
      <span>{children}</span>
    </li>
  );
}

/** Image + copy two-column section. */
export function FeatureSection({
  id,
  kicker,
  title,
  image,
  reverse,
  dark,
  children,
}: {
  id?: string;
  kicker?: string;
  title: string;
  image?: string;
  reverse?: boolean;
  dark?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`scroll-mt-24 py-16 ${dark ? 'bg-ink text-paper' : 'bg-paper text-ink'}`}>
      <div className={`mx-auto grid max-w-[1400px] items-center gap-10 px-4 lg:grid-cols-2 lg:px-8 ${reverse ? 'lg:[&>*:first-child]:order-2' : ''}`}>
        {image && <img src={image} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />}
        <div>
          {kicker && <div className={`text-xs uppercase tracking-[0.3em] ${dark ? 'text-accent' : 'text-accent-strong'}`}>{kicker}</div>}
          <h2 className="mt-3 font-display text-3xl uppercase sm:text-4xl">{title}</h2>
          <div className={`mt-5 space-y-4 leading-relaxed ${dark ? 'text-sand/80' : 'text-slate'}`}>{children}</div>
        </div>
      </div>
    </section>
  );
}

/** Day-by-day programme list. */
export function ProgrammeList({ items }: { items: ProgrammeItem[] }) {
  const { lang } = useLang();
  return (
    <div className="border-t border-mist">
      {items.map((item, i) => (
        <div key={i} className="grid grid-cols-[72px_1fr] items-start gap-4 border-b border-mist py-4">
          <div className="font-display text-lg uppercase leading-tight text-accent-strong">{tr(item.day, lang)}</div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-ink">{tr(item.title, lang)}</h4>
            <span className={`px-2 py-0.5 text-[10px] uppercase tracking-wider ${programmeTypeClasses[item.type]}`}>
              {tr(programmeTypeLabels[item.type], lang)}
            </span>
            {item.time && <span className="text-sm tabular-nums text-slate">{item.time}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Highlighted "still to be confirmed" note. */
export function TbcNote({ children }: { children: ReactNode }) {
  return <p className="border-l-4 border-accent-strong bg-sand px-5 py-4 text-sm text-ink">{children}</p>;
}
