'use client';

import Link from 'next/link';
import { useLang } from '../i18n';

/** Catch-all 404, rendered outside the main layout. */
export function NotFoundPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-abyss px-6 text-center text-paper">
      <img src="/brand/apcv-icon-white.svg" alt="APCV" className="mb-8 h-16 w-auto opacity-80" />
      <div className="font-display text-8xl text-accent">404</div>
      <p className="mt-4 max-w-md text-sand/80">
        {pt ? 'Esta página perdeu o rumo. Volte ao porto de partida.' : 'This page has drifted off course. Head back to port.'}
      </p>
      <Link href="/" className="mt-8 border border-accent px-6 py-3 text-sm uppercase tracking-wide text-accent hover:bg-accent hover:text-abyss">
        {pt ? 'Voltar ao início' : 'Back to home'}
      </Link>
    </div>
  );
}
