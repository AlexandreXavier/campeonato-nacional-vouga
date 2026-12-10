'use client';

import Link from 'next/link';
import { useLang } from '../i18n';
import { pageHeroes } from '../content/site';
import { PageHero } from '../components/PageBlocks';
import { PhotoGallery } from '../components/PhotoGallery';
import { Download, IdCard, Mail } from '../components/icons';

export function GalleryPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  const resources = [
    { Icon: IdCard, title: pt ? 'Acreditação' : 'Accreditation', body: pt ? 'Acreditação para imprensa e fotógrafos.' : 'Accreditation for press and photographers.' },
    { Icon: Download, title: 'Logos', body: pt ? 'Logótipos oficiais da APCV e do campeonato.' : 'Official APCV and championship logos.' },
  ];

  return (
    <div>
      <PageHero kicker={pt ? 'Galeria' : 'Gallery'} title={pt ? 'Galeria' : 'Gallery'} image={pageHeroes.gallery} />

      <section className="bg-ink py-20">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
          <div className="mb-10">
            <p className="mb-2 text-xs uppercase tracking-[0.3em] text-accent">{pt ? 'Galeria de fotografias' : 'Photo gallery'}</p>
            <h2 className="font-display text-3xl uppercase tracking-wide text-paper sm:text-4xl">
              {pt ? 'Campeonato Nacional 2026' : '2026 National Championship'}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-sand/60">
              {pt
                ? 'Costa Nova, agosto de 2026. Clique numa imagem para a ampliar.'
                : 'Costa Nova, August 2026. Click any image to enlarge.'}
            </p>
          </div>
          <PhotoGallery lang={lang} />
        </div>
      </section>

      <section className="bg-paper py-16">
        <div className="mx-auto max-w-[1400px] px-4 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2">
            {resources.map(({ Icon, title, body }) => (
              <div key={title} className="border border-mist p-7">
                <Icon className="h-9 w-9 text-sea" strokeWidth={1.5} />
                <h3 className="mt-4 font-display text-xl text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">{body}</p>
                <p className="mt-3 text-xs uppercase tracking-widest text-accent-strong">{pt ? 'Em breve' : 'Coming soon'}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-l-4 border-accent bg-sand px-8 py-8 sm:flex-row">
            <div className="flex items-center gap-4">
              <Mail className="h-8 w-8 text-accent-strong" strokeWidth={1.5} />
              <div>
                <h3 className="font-display text-xl text-ink">{pt ? 'Contacto de imprensa' : 'Press contact'}</h3>
                <p className="text-sm text-slate">{pt ? 'Para pedidos de imprensa e de imagens.' : 'For press and image requests.'}</p>
              </div>
            </div>
            <Link href="/contacto" className="bg-ink px-6 py-3 text-sm uppercase tracking-wide text-paper hover:bg-sea">
              {pt ? 'Contactar' : 'Get in touch'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
