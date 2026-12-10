/** Language helpers shared by server and client code (no React, no browser APIs). */

export type Lang = 'pt' | 'en';

/** A piece of copy in both languages. */
export type Bi = { pt: string; en: string };

/** Cookie the server reads to render the page already in the chosen language. */
export const LANG_COOKIE = 'vouga_lang';

export const parseLang = (value: string | undefined): Lang => (value === 'en' ? 'en' : 'pt');

/** Value for `<html lang>`. */
export const htmlLang = (lang: Lang) => (lang === 'pt' ? 'pt-PT' : 'en');

/** Pick the current language from a `{ pt, en }` pair, falling back to Portuguese. */
export function tr(text: Bi, lang: Lang): string {
  return text[lang] || text.pt;
}

/** Locale for `toLocaleDateString`. */
export const dateLocale = (lang: Lang) => (lang === 'pt' ? 'pt-PT' : 'en-GB');
