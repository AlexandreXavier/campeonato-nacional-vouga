import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'pt' | 'en';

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
const STORAGE_KEY = 'vouga_lang';

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'pt'));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang === 'pt' ? 'pt-PT' : 'en';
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

/** A piece of copy in both languages. */
export type Bi = { pt: string; en: string };

/** Pick the current language from a `{ pt, en }` pair, falling back to Portuguese. */
export function tr(text: Bi, lang: Lang): string {
  return text[lang] || text.pt;
}

/** Locale for `toLocaleDateString`. */
export const dateLocale = (lang: Lang) => (lang === 'pt' ? 'pt-PT' : 'en-GB');
