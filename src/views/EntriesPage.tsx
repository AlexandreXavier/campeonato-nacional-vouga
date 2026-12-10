'use client';

import Link from 'next/link';
import { tr, useLang } from '../i18n';
import { CONTACT, EVENT, pageHeroes } from '../content/site';
import { PageHero } from '../components/PageBlocks';
import { ArrowRight, ArrowUpRight, Mail } from '../components/icons';

/** Entries: links to the online form once EVENT.entriesUrl is set, otherwise "opening soon". */
export function EntriesPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const open = Boolean(EVENT.entriesUrl);

  return (
    <div>
      <PageHero
        kicker={`Nacional ${EVENT.edition}`}
        title={pt ? 'Inscrições' : 'Entries'}
        subtitle={tr(EVENT.dates, lang)}
        image={pageHeroes.sailors}
      />

      <section className="bg-sand py-20">
        <div className="mx-auto max-w-2xl px-4 text-center lg:px-8">
          <div className="mx-auto mb-8 h-0.5 w-16 bg-accent" />
          {open ? (
            <>
              <h2 className="font-display text-4xl uppercase text-ink">{pt ? 'Inscrições abertas' : 'Entries are open'}</h2>
              <p className="mx-auto mt-5 max-w-md leading-relaxed text-slate">
                {pt ? 'Faça a inscrição do seu barco e da sua tripulação no formulário online.' : 'Enter your boat and crew using the online form.'}
              </p>
              <a
                href={EVENT.entriesUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex items-center gap-2 bg-ink px-8 py-4 text-sm uppercase tracking-wide text-paper hover:bg-sea"
              >
                {pt ? 'Fazer inscrição' : 'Enter now'} <ArrowUpRight className="h-4 w-4" />
              </a>
            </>
          ) : (
            <>
              <h2 className="font-display text-4xl uppercase text-ink">{pt ? 'Inscrições abrem em breve' : 'Entries open soon'}</h2>
              <p className="mx-auto mt-5 max-w-md leading-relaxed text-slate">
                {pt
                  ? 'As inscrições abrem com a publicação do Anúncio de Regata. Para manifestar interesse ou tirar dúvidas, escreva à organização.'
                  : 'Entries open when the Notice of Race is published. To register your interest or ask a question, write to the organisers.'}
              </p>
              <a
                href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(`Inscrição — Nacional Classe Vouga ${EVENT.edition}`)}`}
                className="mt-8 inline-flex items-center gap-2 bg-ink px-8 py-4 text-sm uppercase tracking-wide text-paper hover:bg-sea"
              >
                <Mail className="h-4 w-4" /> {CONTACT.email}
              </a>
            </>
          )}
          <p className="mt-8 text-sm">
            <Link href="/informacao-velejadores" className="inline-flex items-center gap-1 text-accent-strong hover:underline">
              {pt ? 'Informação aos velejadores' : 'Sailor information'} <ArrowRight className="h-4 w-4" />
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
