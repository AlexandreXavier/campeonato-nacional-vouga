import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { LanguageProvider } from '../i18n';
import { LANG_COOKIE, htmlLang, parseLang } from '../lang';
import '../styles.css';

const SITE_URL = 'https://campeonato-nacional-vouga.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Campeonato Nacional Classe Vouga 2027',
  description:
    'Campeonato Nacional da Classe Vouga 2027 — Clube de Vela da Costa Nova, Ria de Aveiro, Portugal. Site oficial do campeonato organizado pelo CVCN e pela Associação Portuguesa Classe Vouga.',
  icons: {
    icon: [
      { url: '/brand/favicon-64.png', type: 'image/png', sizes: '64x64' },
      { url: '/brand/favicon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/brand/favicon-180.png',
  },
  openGraph: {
    title: 'Campeonato Nacional da Classe Vouga 2027',
    description: 'Costa Nova · Ria de Aveiro · Portugal. O título nacional da Classe Vouga.',
    type: 'website',
    url: `${SITE_URL}/`,
    images: [
      {
        url: `${SITE_URL}/og-image.jpg`,
        type: 'image/jpeg',
        width: 1080,
        height: 720,
        alt: 'Tripulação de um Vouga a velejar na Ria de Aveiro',
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b1a30',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return (
    <html lang={htmlLang(lang)}>
      <head>
        {/* Same Google Fonts stylesheet as the Vite site; next/font would rename the families and change rendering. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <LanguageProvider initialLang={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
