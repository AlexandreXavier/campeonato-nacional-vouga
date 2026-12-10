'use client';

import Link from 'next/link';
import { tr, useLang, type Bi } from '../i18n';
import { CONTACT, EVENT, LEGAL, PHOTO_CREDIT } from '../content/site';

const COLUMNS: { title: Bi; links: [string, Bi][] }[] = [
  {
    title: { pt: 'Evento', en: 'Event' },
    links: [
      ['/campeonato', { pt: 'Campeonato', en: 'Championship' }],
      ['/programa', { pt: 'Programa', en: 'Programme' }],
      ['/sede', { pt: 'Sede', en: 'Venue' }],
      ['/noticias', { pt: 'Notícias', en: 'News' }],
    ],
  },
  {
    title: { pt: 'Velejadores', en: 'Sailors' },
    links: [
      ['/inscricoes', { pt: 'Inscrições', en: 'Entries' }],
      ['/frota', { pt: 'A Frota', en: 'The Fleet' }],
      ['/documentos', { pt: 'Documentos oficiais', en: 'Official documents' }],
      ['/resultados', { pt: 'Resultados', en: 'Results' }],
    ],
  },
  {
    title: { pt: 'Informação', en: 'Information' },
    links: [
      ['/alojamento', { pt: 'Alojamento', en: 'Accommodation' }],
      ['/galeria', { pt: 'Galeria', en: 'Gallery' }],
      ['/parceiros', { pt: 'Parceiros', en: 'Partners' }],
      ['/contacto', { pt: 'Contacto', en: 'Contact' }],
    ],
  },
];

export function Footer() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  return (
    <footer className="bg-abyss text-sand">
      <div className="mx-auto max-w-[1400px] px-4 py-14 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <img src="/brand/apcv-logo-h-white.svg" alt="APCV — Associação Portuguesa Classe Vouga" className="h-16 w-auto opacity-90" />
            <div className="mt-5 font-display text-2xl tracking-wide text-paper">NACIONAL {EVENT.edition}</div>
            <div className="mt-0.5 text-[11px] tracking-[0.2em] text-accent">CAMPEONATO NACIONAL CLASSE VOUGA</div>
            <p className="mt-4 text-sm text-sand/70">
              {tr(EVENT.dates, lang)} · {tr(EVENT.venue, lang)}, Ria de Aveiro, Portugal.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title.en}>
              <h4 className="font-display text-sm uppercase tracking-widest text-accent">{tr(col.title, lang)}</h4>
              <ul className="mt-4 space-y-2 text-sm text-sand/80">
                {col.links.map(([to, label]) => (
                  <li key={to}>
                    <Link href={to} className="hover:text-accent">
                      {tr(label, lang)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="horizon-rule my-10" />

        <div className="flex flex-col gap-4 text-xs text-sand/50 lg:flex-row lg:items-center lg:justify-between">
          <p>
            © {new Date().getFullYear()} Associação Portuguesa Classe Vouga · Clube de Vela da Costa Nova.{' '}
            {pt ? 'Fotografias' : 'Photos'}: {PHOTO_CREDIT}.
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li>
              <a href={LEGAL.privacy} target="_blank" rel="noreferrer" className="hover:text-accent">
                {pt ? 'Política de Privacidade' : 'Privacy Policy'}
              </a>
            </li>
            <li>
              <a href={LEGAL.terms} target="_blank" rel="noreferrer" className="hover:text-accent">
                {pt ? 'Termos e Condições' : 'Terms & Conditions'}
              </a>
            </li>
            <li>
              <a href={LEGAL.complaints} target="_blank" rel="noreferrer" className="hover:text-accent">
                {pt ? 'Livro de Reclamações' : 'Complaints Book'}
              </a>
            </li>
            <li>
              <a href={CONTACT.classSite} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                classevouga.pt
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
