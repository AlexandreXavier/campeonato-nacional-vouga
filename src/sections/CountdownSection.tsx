'use client';

import { tr, useLang } from '../i18n';
import { CONTACT, EVENT } from '../content/site';
import { Countdown } from '../components/Countdown';
import { Mail } from '../components/icons';

/** Countdown band. Until EVENT.start is set, it announces that dates are coming instead. */
export function CountdownSection() {
  const { lang, t } = useLang();
  const pt = lang === 'pt';
  const target = EVENT.start ? new Date(EVENT.start).getTime() : null;

  return (
    <section className="bg-sand py-16">
      <div className="mx-auto flex max-w-[1400px] flex-col items-center gap-8 px-4 text-center lg:flex-row lg:justify-between lg:px-8 lg:text-left">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-accent-strong">
            {target ? t('countdown_title') : `Nacional ${EVENT.edition}`}
          </div>
          <h2 className="mt-2 font-display text-3xl uppercase text-ink sm:text-4xl">{tr(EVENT.startLabel, lang)}</h2>
          {!target && (
            <p className="mt-3 max-w-xl text-slate">
              {pt
                ? 'As datas do Nacional 2027 serão anunciadas em breve, juntamente com o Anúncio de Regata.'
                : 'The 2027 Nationals dates will be announced soon, together with the Notice of Race.'}
            </p>
          )}
        </div>
        {target ? (
          <Countdown target={target} dark />
        ) : (
          <a
            href={`mailto:${CONTACT.email}?subject=${encodeURIComponent('Nacional Classe Vouga 2027')}`}
            className="inline-flex items-center gap-2 bg-ink px-6 py-3 text-sm uppercase tracking-wide text-paper transition-colors hover:bg-sea"
          >
            <Mail className="h-4 w-4" /> {pt ? 'Quero ser avisado' : 'Keep me posted'}
          </a>
        )}
      </div>
    </section>
  );
}
