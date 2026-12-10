import { enGB, ptPT } from '@clerk/localizations';
import type { Lang } from '../../lang';

// Clerk's stock title names the Clerk application ("Continuar em campionato-nacional-vouga"): say what the account is for instead.
const start = {
  pt: {
    title: 'Inscrições e organização',
    subtitle: 'Entre com o seu email ou com a sua conta Google. Se ainda não tem conta, fica criada agora.',
  },
  en: {
    title: 'Entries and organisers',
    subtitle: 'Sign in with your email or your Google account. If you have no account yet, it is created now.',
  },
};

/** Clerk screens in the visitor's language, with the site's own sign-in wording. */
export function clerkLocalization(lang: Lang) {
  const base = lang === 'pt' ? ptPT : enGB;
  const { title, subtitle } = start[lang];
  return {
    ...base,
    signIn: {
      ...base.signIn,
      start: { ...base.signIn?.start, title, subtitle, titleCombined: title, subtitleCombined: subtitle },
    },
  };
}
