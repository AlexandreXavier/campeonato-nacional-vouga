'use client';

import { useLang } from '../i18n';
import { CONTACT, pageHeroes } from '../content/site';
import { PageHero } from '../components/PageBlocks';
import { Mail, MapPin, Phone, Send } from '../components/icons';

export function ContactPage() {
  const { lang } = useLang();
  const pt = lang === 'pt';
  const subject = encodeURIComponent(pt ? 'Nacional Classe Vouga 2027' : 'Vouga Nationals 2027');

  return (
    <div>
      <PageHero kicker={pt ? 'Contacto' : 'Contact'} title={pt ? 'Contacto' : 'Contact'} image={pageHeroes.contact} />

      <section className="bg-paper py-16">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-4 lg:grid-cols-2 lg:px-8">
          <div>
            <h2 className="font-display text-3xl uppercase text-ink">{pt ? 'Fale connosco' : 'Get in touch'}</h2>
            <p className="mt-4 leading-relaxed text-slate">
              {pt
                ? 'Dúvidas sobre o campeonato, inscrições, imprensa ou patrocínios? Escreva-nos e a organização responde com a maior brevidade possível.'
                : 'Questions about the championship, entries, press or sponsorship? Write to us and the organisers will reply as soon as possible.'}
            </p>
            <div className="mt-8 space-y-4 text-sm">
              <div className="flex items-start gap-3 text-ink">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent-strong" />
                <a href={CONTACT.mapsUrl} target="_blank" rel="noreferrer" className="hover:text-accent-strong">
                  {CONTACT.address.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </a>
              </div>
              <div className="flex items-center gap-3 text-ink">
                <Phone className="h-5 w-5 shrink-0 text-accent-strong" />
                <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`} className="hover:text-accent-strong">
                  {CONTACT.phone}
                </a>
                <span className="text-xs text-slate">{pt ? '(chamada para rede móvel nacional)' : '(call to a Portuguese mobile number)'}</span>
              </div>
              <div className="flex items-center gap-3 text-ink">
                <Mail className="h-5 w-5 shrink-0 text-accent-strong" />
                <a href={`mailto:${CONTACT.email}`} className="hover:text-accent-strong">
                  {CONTACT.email}
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center bg-sand p-8">
            <h3 className="font-display text-2xl uppercase text-ink">{pt ? 'Enviar mensagem' : 'Send a message'}</h3>
            <p className="mt-3 leading-relaxed text-slate">
              {pt
                ? 'O botão abre o seu programa de email com a mensagem já endereçada à organização.'
                : 'The button opens your email app with the message already addressed to the organisers.'}
            </p>
            <a
              href={`mailto:${CONTACT.email}?subject=${subject}`}
              className="mt-6 inline-flex w-fit items-center gap-2 bg-ink px-8 py-3 text-sm uppercase tracking-wide text-paper transition-colors hover:bg-sea"
            >
              {pt ? 'Escrever email' : 'Write an email'} <Send className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
