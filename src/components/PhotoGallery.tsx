'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Lang } from '../i18n';
import { GALLERY_COUNT, PHOTO_CREDIT, photo, photoSmall } from '../content/site';
import { ChevronLeft, ChevronRight, X } from './icons';

const PER_PAGE = 24;
const ALL = Array.from({ length: GALLERY_COUNT }, (_, i) => i + 1);

/** Photo grid with "load more" and a keyboard-driven lightbox (Esc / ← / →). */
export function PhotoGallery({ lang }: { lang: Lang }) {
  const pt = lang === 'pt';
  const [shown, setShown] = useState(PER_PAGE);
  const [open, setOpen] = useState<number | null>(null);
  const photos = ALL.slice(0, shown);
  const alt = (n: number) => `${pt ? 'Campeonato Nacional Classe Vouga 2026 — foto' : 'Vouga Class Nationals 2026 — photo'} ${n}`;

  const close = useCallback(() => setOpen(null), []);
  const prev = useCallback(() => setOpen((i) => (i === null ? null : (i - 1 + GALLERY_COUNT) % GALLERY_COUNT)), []);
  const next = useCallback(() => setOpen((i) => (i === null ? null : (i + 1) % GALLERY_COUNT)), []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close, prev, next]);

  useEffect(() => {
    document.body.style.overflow = open === null ? '' : 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <div className="grid grid-cols-2 gap-0.5 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((n, i) => (
          <button
            key={n}
            onClick={() => setOpen(i)}
            className="group relative aspect-[3/2] overflow-hidden bg-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <img
              src={photoSmall(n)}
              alt={alt(n)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-abyss/0 transition-colors duration-300 group-hover:bg-abyss/25" />
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-2 border-t border-sea/30 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-sand/60">
          {`${photos.length} / ${GALLERY_COUNT} ${pt ? 'fotografias' : 'photos'} · Nacional 2026`}
        </p>
        <p className="text-sm text-sand/60">
          {pt ? 'Fotografias' : 'Photos'}: <span className="text-accent">{PHOTO_CREDIT}</span>
        </p>
      </div>

      {shown < GALLERY_COUNT && (
        <div className="mt-6 text-center">
          <button
            onClick={() => setShown((s) => Math.min(s + PER_PAGE, GALLERY_COUNT))}
            className="inline-flex items-center gap-2 border border-sea/50 px-8 py-3 text-sm uppercase tracking-wide text-paper hover:border-accent hover:text-accent"
          >
            {pt ? 'Ver mais fotografias' : 'Load more photos'}
          </button>
        </div>
      )}

      {open !== null && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-abyss/96 p-4 sm:p-8" onClick={close}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            aria-label={pt ? 'Anterior' : 'Previous'}
            className="absolute left-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center bg-black/50 text-paper hover:bg-black/80 sm:left-4"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <img
            src={photo(open + 1)}
            alt={alt(open + 1)}
            className="max-h-[85vh] max-w-full object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            aria-label={pt ? 'Seguinte' : 'Next'}
            className="absolute right-2 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center bg-black/50 text-paper hover:bg-black/80 sm:right-4"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
          <button
            onClick={close}
            aria-label={pt ? 'Fechar' : 'Close'}
            className="absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center bg-black/50 text-paper hover:bg-black/80 sm:right-4 sm:top-4"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 px-3 py-1 text-xs text-sand/80">
            {open + 1} / {GALLERY_COUNT} · © {PHOTO_CREDIT}
          </div>
        </div>
      )}
    </>
  );
}
