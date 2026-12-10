import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { ClerkProvider } from '@clerk/nextjs';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';
import { ScrollReset } from '../../components/ScrollReset';
import { ConvexClientProvider } from '../../components/conta/ConvexClientProvider';
import { LangSync } from '../../components/conta/LangSync';
import { clerkLocalization } from '../../components/conta/localizacao';
import { SIGN_IN_PATH } from '../../components/conta/rotas';
import { LANG_COOKIE, parseLang } from '../../lang';

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Clerk screens in the site's palette and type: square corners, navy buttons, Inter body, Oswald buttons. */
const appearance = {
  variables: {
    colorPrimary: 'var(--color-ink)',
    colorPrimaryForeground: 'var(--color-paper)',
    colorForeground: 'var(--color-ink)',
    colorMutedForeground: 'var(--color-slate)',
    colorBackground: '#fff',
    colorInput: '#fff',
    colorInputForeground: 'var(--color-ink)',
    colorBorder: 'var(--color-mist)',
    colorNeutral: 'var(--color-ink)',
    colorRing: 'var(--color-accent-strong)',
    colorDanger: 'oklch(52% 0.19 27)',
    colorSuccess: 'var(--color-accent-strong)',
    borderRadius: '0px',
    fontFamily: 'var(--font-sans)',
    fontFamilyButtons: 'var(--font-display)',
    fontSize: '0.9375rem',
  },
  elements: {
    formButtonPrimary: 'uppercase tracking-wide',
    headerTitle: 'font-display uppercase tracking-wide',
    socialButtonsBlockButtonText: 'font-sans',
  },
};

/** Shell for the account area (login, /admin, inscrições): same header and footer as the public site, plus Clerk and Convex. */
export default async function ContaLayout({ children }: { children: ReactNode }) {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return (
    <ClerkProvider
      localization={clerkLocalization(lang)}
      appearance={appearance}
      signInUrl={SIGN_IN_PATH}
      signUpUrl={SIGN_IN_PATH}
    >
      <ConvexClientProvider>
        <LangSync />
        <div className="flex min-h-screen flex-col">
          <ScrollReset />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </ConvexClientProvider>
    </ClerkProvider>
  );
}
