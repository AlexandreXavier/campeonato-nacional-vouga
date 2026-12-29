'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { tr, useLang, type Bi, type DictKey } from '../i18n';
import { enabled } from '../condicoes/enabled';
import { EVENT } from '../content/site';
import { ChevronDown, Menu, X } from './icons';

interface NavChild {
  label: Bi;
  to: string;
}
interface NavItem {
  key: DictKey;
  to: string;
  children?: NavChild[];
}

const NAV: NavItem[] = [
  { key: 'nav_championship', to: '/campeonato' },
  { key: 'nav_programme', to: '/programa' },
  {
    key: 'nav_sailors',
    to: '/informacao-velejadores',
    children: [
      { label: { pt: 'Informação aos velejadores', en: 'Sailor information' }, to: '/informacao-velejadores' },
      ...(enabled ? [{ label: { pt: 'Condições', en: 'Conditions' }, to: '/condicoes' }] : []),
      { label: { pt: 'A Frota', en: 'The Fleet' }, to: '/frota' },
      { label: { pt: 'Perguntas frequentes', en: 'FAQ' }, to: '/faq' },
      { label: { pt: 'Inscrições', en: 'Entries' }, to: '/inscricoes' },
      { label: { pt: 'Documentos oficiais', en: 'Official documents' }, to: '/documentos' },
      { label: { pt: 'Resultados', en: 'Results' }, to: '/resultados' },
    ],
  },
  {
    key: 'nav_visit',
    to: '/sede',
    children: [
      { label: { pt: 'Sede', en: 'Venue' }, to: '/sede' },
      { label: { pt: 'Logística', en: 'Logistics' }, to: '/logistica' },
      { label: { pt: 'Alojamento', en: 'Accommodation' }, to: '/alojamento' },
    ],
  },
  { key: 'nav_sponsorship', to: '/patrocinio' },
  {
    key: 'nav_media_group',
    to: '/noticias',
    children: [
      { label: { pt: 'Notícias', en: 'News' }, to: '/noticias' },
      { label: { pt: 'Galeria', en: 'Gallery' }, to: '/galeria' },
      { label: { pt: 'Parceiros', en: 'Partners' }, to: '/parceiros' },
    ],
  },
  { key: 'nav_race', to: '/regata' },
  { key: 'nav_game', to: '/jogo' },
  { key: 'nav_contact', to: '/contacto' },
];

function useScrolled(threshold = 40) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
}

function LangSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <button onClick={() => setLang('pt')} className={lang === 'pt' ? 'text-accent' : 'hover:text-paper'} aria-pressed={lang === 'pt'}>
        PT
      </button>
      <span className="text-sand/30">/</span>
      <button onClick={() => setLang('en')} className={lang === 'en' ? 'text-accent' : 'hover:text-paper'} aria-pressed={lang === 'en'}>
        EN
      </button>
    </div>
  );
}

export function Header() {
  const { lang, t } = useLang();
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled || open || pathname === '/condicoes' || pathname === '/jogo' || pathname === '/regata' ? 'bg-abyss/95 backdrop-blur-sm shadow-lg' : 'bg-gradient-to-b from-abyss/70 to-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 lg:px-8">
        <Link href="/" className="flex items-center gap-3 leading-none text-paper">
          <img src="/brand/apcv-icon-white.svg" alt="APCV" className="h-9 w-auto flex-shrink-0 sm:h-10" />
          <div className="h-7 w-px flex-shrink-0 bg-accent/40" />
          <div className="flex flex-col">
            <span className="font-display text-lg tracking-wide sm:text-xl">NACIONAL {EVENT.edition}</span>
            <span className="text-[10px] tracking-[0.25em] text-accent">CLASSE VOUGA</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 xl:flex">
          {NAV.map((item) => (
            <div key={item.key} className="group relative">
              <Link
                href={item.to}
                aria-current={pathname === item.to ? 'page' : undefined}
                prefetch={item.to === '/regata' ? false : undefined}
                className="flex items-center gap-1 whitespace-nowrap px-2 py-2 text-[13px] uppercase tracking-wide text-sand/90 transition-colors hover:text-accent aria-[current=page]:text-accent"
              >
                {t(item.key)}
                {item.children && <ChevronDown className="h-3 w-3 opacity-70" />}
              </Link>
              {item.children && (
                <div className="invisible absolute left-0 top-full min-w-56 translate-y-1 border-t-2 border-accent bg-abyss/98 opacity-0 shadow-2xl backdrop-blur transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  {item.children.map((child) => (
                    <Link key={child.to} href={child.to} prefetch={child.to === '/condicoes' ? false : undefined} className="block px-4 py-3 text-[13px] text-sand/85 hover:bg-sea/20 hover:text-accent">
                      {tr(child.label, lang)}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <LangSwitch className="hidden text-xs text-sand/80 sm:flex" />
          <Link
            href="/inscricoes"
            className="hidden rounded-none border border-accent/60 px-3 py-1.5 text-xs uppercase tracking-wide text-accent transition-colors hover:bg-accent hover:text-abyss lg:inline-block"
          >
            {t('cta_register')}
          </Link>
          <button className="text-paper xl:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open}>
            {open ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          className="max-h-[calc(100vh-64px)] overflow-y-auto border-t border-sea/30 bg-abyss/98 px-4 pb-8 pt-2 xl:hidden"
          // Close on any link tap, including a link to the page already open (pathname does not change then).
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a')) setOpen(false);
          }}
        >
          {NAV.map((item) => (
            <MobileNavItem key={item.key} item={item} label={t(item.key)} />
          ))}
          <div className="mt-6 flex items-center gap-4 border-t border-sea/30 pt-6">
            <Link href="/inscricoes" className="flex-1 border border-accent px-4 py-3 text-center text-sm uppercase tracking-wide text-accent">
              {t('cta_register')}
            </Link>
            <LangSwitch className="text-sm text-sand" />
          </div>
        </div>
      )}
    </header>
  );
}

function MobileNavItem({ item, label }: { item: NavItem; label: string }) {
  const { lang } = useLang();
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="border-b border-sea/20">
      <div className="flex items-center justify-between">
        <Link href={item.to} className="flex-1 py-3.5 font-display text-lg uppercase tracking-wide text-sand">
          {label}
        </Link>
        {item.children && (
          <button onClick={() => setExpanded((v) => !v)} className="p-3 text-accent" aria-label="Expand" aria-expanded={expanded}>
            <ChevronDown className={`h-5 w-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>
      {item.children && expanded && (
        <div className="pb-3 pl-3">
          {item.children.map((child) => (
            <Link key={child.to} href={child.to} prefetch={child.to === '/condicoes' ? false : undefined} className="block py-2 text-sm text-sand/70">
              {tr(child.label, lang)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
