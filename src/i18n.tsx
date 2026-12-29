'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { LANG_COOKIE, htmlLang, type Lang } from './lang';

export { LANG_COOKIE, dateLocale, htmlLang, parseLang, tr, type Bi, type Lang } from './lang';

/** UI dictionary. Page copy lives next to each page; shared labels live here. */
const dict = {
  nav_championship: { pt: 'Campeonato', en: 'Championship' },
  nav_programme: { pt: 'Programa', en: 'Programme' },
  nav_sailors: { pt: 'Velejadores', en: 'Sailors' },
  nav_visit: { pt: 'Visitar', en: 'Visit' },
  nav_media_group: { pt: 'Notícias', en: 'News' },
  nav_sponsorship: { pt: 'Patrocínio', en: 'Sponsorship' },
  nav_venue: { pt: 'Sede', en: 'Venue' },
  nav_logistics: { pt: 'Logística', en: 'Logistics' },
  nav_accommodation: { pt: 'Alojamento', en: 'Accommodation' },
  nav_news: { pt: 'Notícias', en: 'News' },
  nav_media: { pt: 'Galeria', en: 'Gallery' },
  nav_partners: { pt: 'Parceiros', en: 'Partners' },
  nav_race: { pt: 'Regata', en: 'Race' },
  nav_game: { pt: 'Jogo', en: 'Game' },
  nav_contact: { pt: 'Contacto', en: 'Contact' },
  cta_event: { pt: 'O Campeonato', en: 'The Event' },
  cta_register: { pt: 'Inscrições', en: 'Entries' },
  cta_fleet: { pt: 'A Frota', en: 'The Fleet' },
  countdown_title: { pt: 'Contagem decrescente para o Nacional', en: 'Countdown to the Nationals' },
  days: { pt: 'Dias', en: 'Days' },
  hours: { pt: 'Horas', en: 'Hours' },
  minutes: { pt: 'Minutos', en: 'Minutes' },
  seconds: { pt: 'Segundos', en: 'Seconds' },
  read_more: { pt: 'Ler mais', en: 'Read more' },
  all_news: { pt: 'Todas as notícias', en: 'All news' },
  latest_news: { pt: 'Últimas Notícias', en: 'Latest News' },
  our_partners: { pt: 'Os nossos parceiros', en: 'Our Partners' },
  full_programme: { pt: 'Programa completo', en: 'Full programme' },
} as const;

export type DictKey = keyof typeof dict;

interface LangContext {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: DictKey) => string;
}

const Ctx = createContext<LangContext | null>(null);

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Persist the language for the server (root layout, Clerk screens) to read on the next request. */
export function writeLangCookie(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

export function LanguageProvider({ initialLang, children }: { initialLang: Lang; children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang);

  // Visitors from the Vite site kept their choice in localStorage: carry it over to the cookie once.
  useEffect(() => {
    if (document.cookie.split('; ').some((c) => c.startsWith(`${LANG_COOKIE}=`))) return;
    try {
      if (localStorage.getItem(LANG_COOKIE) === 'en') setLang('en');
    } catch {
      // Storage blocked: keep the server's language.
    }
  }, []);

  useEffect(() => {
    writeLangCookie(lang);
    document.documentElement.lang = htmlLang(lang);
  }, [lang]);

  return (
    <Ctx.Provider value={{ lang, setLang, t: (key) => dict[key]?.[lang] ?? String(key) }}>
      {children}
    </Ctx.Provider>
  );
}

export function useLang() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useLang must be used within LanguageProvider');
  return ctx;
}
