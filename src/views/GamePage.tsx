'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useLang } from '../i18n';

/** The game is a self-contained static page in `public/jogo-regata/`; its styles and keys stay inside the frame. */
const GAME_URL = '/jogo-regata/index.html';

export function GamePage() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const frame = useRef<HTMLIFrameElement>(null);

  // Keyboard controls work straight away, without clicking the game first.
  useEffect(() => frame.current?.focus({ preventScroll: true }), []);

  // On short screens (phones held sideways) the game covers the header, so all its controls fit.
  return (
    <div className="flex h-dvh min-h-[480px] flex-col bg-abyss pt-[60px] sm:pt-16 [@media(max-height:520px)]:fixed [@media(max-height:520px)]:inset-0 [@media(max-height:520px)]:z-[60] [@media(max-height:520px)]:min-h-0 [@media(max-height:520px)]:pt-0!">
      <div className="flex items-center justify-between gap-3 border-t border-sea/30 px-4 py-2 lg:px-8">
        <Link href="/" className="hidden shrink-0 text-xs uppercase tracking-wide text-accent [@media(max-height:520px)]:inline">
          ← {pt ? 'Site' : 'Website'}
        </Link>
        <h1 className="mr-auto font-display text-sm uppercase tracking-widest text-sand">
          {pt ? 'Regata na Ria de Aveiro' : 'Ria de Aveiro race (in Portuguese)'}
        </h1>
        <Link href="/regata" className="shrink-0 text-xs uppercase tracking-wide text-accent hover:underline">{pt ? 'Ver regata' : 'Watch race'}</Link>
        <a href={GAME_URL} target="_blank" rel="noreferrer" className="shrink-0 text-xs uppercase tracking-wide text-accent hover:underline">
          {pt ? 'Ecrã inteiro' : 'Full screen'} ↗
        </a>
      </div>
      <iframe ref={frame} src={GAME_URL} title={pt ? 'Jogo de regata do Vouga' : 'Vouga sailing race game'} allow="autoplay; fullscreen" className="block min-h-0 w-full flex-1 border-0" />
    </div>
  );
}
