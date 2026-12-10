'use client';

import { tr, useLang } from '../i18n';
import { officialDocuments, pageHeroes, results, type EventDocument } from '../content/site';
import { PageHero } from '../components/PageBlocks';
import { Download, FileText, Trophy } from '../components/icons';

/** List of PDFs hosted on the site. Used for both official documents and results. */
export function DocumentsPage({ kind }: { kind: 'documents' | 'results' }) {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const isResults = kind === 'results';
  const docs: EventDocument[] = isResults ? results : officialDocuments;
  const Icon = isResults ? Trophy : FileText;

  return (
    <div>
      <PageHero
        kicker={pt ? 'Velejadores' : 'Sailors'}
        title={isResults ? (pt ? 'Resultados' : 'Results') : pt ? 'Documentos oficiais' : 'Official documents'}
        subtitle={
          isResults
            ? pt
              ? 'Classificações oficiais do Campeonato Nacional da Classe Vouga.'
              : 'Official standings of the Vouga Class National Championship.'
            : pt
              ? 'Anúncio de Regata, Instruções de Regata e avisos oficiais.'
              : 'Notice of Race, Sailing Instructions and official notices.'
        }
        image={pageHeroes.documents}
      />

      <section className="bg-paper py-16">
        <div className="mx-auto max-w-3xl px-4 lg:px-8">
          <ul className="border-t border-mist">
            {docs.map((doc) => (
              <li key={doc.title.en} className="flex items-center justify-between gap-4 border-b border-mist py-5">
                <div className="flex items-center gap-4">
                  <Icon className="h-7 w-7 shrink-0 text-sea" strokeWidth={1.5} />
                  <span className="font-display text-lg text-ink">{tr(doc.title, lang)}</span>
                </div>
                {doc.url ? (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-2 bg-ink px-4 py-2 text-xs uppercase tracking-wide text-paper hover:bg-sea"
                  >
                    <Download className="h-4 w-4" /> PDF
                  </a>
                ) : (
                  <span className="shrink-0 text-xs uppercase tracking-widest text-accent-strong">{pt ? 'Em breve' : 'Coming soon'}</span>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-slate">
            {pt
              ? 'Os documentos ficam disponíveis aqui assim que forem publicados pela organização.'
              : 'Documents will be available here as soon as the organisers publish them.'}
          </p>
        </div>
      </section>
    </div>
  );
}
