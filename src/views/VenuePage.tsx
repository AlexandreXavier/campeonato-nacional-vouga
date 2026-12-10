'use client';

import { useLang } from '../i18n';
import { CONTACT, images, pageHeroes } from '../content/site';
import { FeatureSection, PageHero } from '../components/PageBlocks';
import { MapPin } from '../components/icons';

export function VenuePage() {
  const { lang } = useLang();
  const pt = lang === 'pt';

  return (
    <div>
      <PageHero
        kicker={pt ? 'Sede' : 'Venue'}
        title={pt ? 'A Sede' : 'The Venue'}
        subtitle={
          pt
            ? 'Clube de Vela da Costa Nova, na Ria de Aveiro: a casa do campeonato.'
            : 'Clube de Vela da Costa Nova, on the Ria de Aveiro: home of the championship.'
        }
        image={pageHeroes.venue}
      />

      <FeatureSection id="costa-nova" kicker="Costa Nova do Prado" title={pt ? 'Entre a ria e o mar' : 'Between the lagoon and the sea'} image={images.venueCostaNova}>
        <p>
          {pt
            ? 'A Costa Nova do Prado, no município de Ílhavo, fica numa faixa de areia entre a Ria de Aveiro e o Atlântico. É conhecida pelos seus palheiros às riscas coloridas e pela longa tradição ligada à ria.'
            : "Costa Nova do Prado, in the municipality of Ílhavo, sits on a strip of sand between the Ria de Aveiro and the Atlantic. It is known for its colourful striped houses ('palheiros') and its long tradition on the lagoon."}
        </p>
        <p>
          {pt
            ? 'Aveiro fica a cerca de 15 minutos de carro e a praia está a poucos passos do clube. [A CONFIRMAR]'
            : 'Aveiro is about 15 minutes away by car and the beach is a short walk from the club. [TBC]'}
        </p>
      </FeatureSection>

      <FeatureSection id="clube" kicker="CVCN" title={pt ? 'O clube anfitrião' : 'The host club'} image={images.venueClub} reverse dark>
        <p>
          {pt
            ? 'O Clube de Vela da Costa Nova acolhe o campeonato em terra: secretariado de regata, parque de barcos, reunião de timoneiros e entrega de prémios. [A CONFIRMAR]'
            : "The Clube de Vela da Costa Nova hosts the championship ashore: race office, boat park, skippers' briefing and prize-giving. [TBC]"}
        </p>
        <p className="flex items-start gap-2">
          <MapPin className="mt-1 h-4 w-4 shrink-0 text-accent" />
          <span>
            {pt ? 'Morada: [A CONFIRMAR]' : 'Address: [TBC]'} ·{' '}
            <a href={CONTACT.mapsUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              {pt ? 'Ver APCV no mapa' : 'See APCV on the map'}
            </a>
          </span>
        </p>
      </FeatureSection>

      <FeatureSection id="campo-de-regatas" kicker={pt ? 'Campo de regatas' : 'Racing area'} title="Ria de Aveiro" image={images.venueRia}>
        <p>
          {pt
            ? 'As regatas disputam-se nas águas abrigadas da Ria de Aveiro, junto à Costa Nova e à Barra. A localização exata dos percursos será definida nas Instruções de Regata.'
            : 'Racing takes place on the sheltered waters of the Ria de Aveiro, off Costa Nova and Barra. The exact course areas will be set in the Sailing Instructions.'}
        </p>
        <p>
          {pt
            ? 'A maré e a brisa de verão fazem da ria um campo de regatas técnico, onde o conhecimento local conta.'
            : 'Tide and the summer breeze make the lagoon a technical racing area where local knowledge counts.'}
        </p>
      </FeatureSection>
    </div>
  );
}
