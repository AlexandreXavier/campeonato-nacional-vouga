/**
 * All site content for the Campeonato Nacional da Classe Vouga, in one place.
 *
 * Edit this file to update the site. Every text is a `{ pt, en }` pair.
 * Anything marked [A CONFIRMAR] / [TBC] still needs to be checked by the organisers.
 */
import type { Bi } from '../lang';

// ---------------------------------------------------------------- event

export const EVENT = {
  edition: 2027,
  /**
   * Championship start, as an ISO date with time zone, e.g. '2027-08-06T10:00:00+01:00'.
   * While it is null the site shows "dates to be announced" and hides the countdown.
   */
  start: null as string | null,
  /** Short date line shown in the hero, header and footer. Update together with `start`. */
  dates: { pt: 'Verão 2027 · datas a anunciar', en: 'Summer 2027 · dates to be announced' } satisfies Bi,
  /** Date line used on the countdown band once `start` is set, e.g. { pt: '6 agosto 2027', en: '6 August 2027' }. */
  startLabel: { pt: 'Datas a anunciar', en: 'Dates to be announced' } satisfies Bi,
  place: { pt: 'Costa Nova · Ria de Aveiro · Portugal', en: 'Costa Nova · Ria de Aveiro · Portugal' } satisfies Bi,
  venue: { pt: 'Clube de Vela da Costa Nova', en: 'Clube de Vela da Costa Nova' } satisfies Bi,
  /** Online entry form. While empty, the entries page shows "opening soon" and an email link. */
  entriesUrl: '',
};

export const CONTACT = {
  email: 'classevouga.dir@gmail.com',
  phone: '+351 919 470 333',
  address: ['Avenida José Estevão, N.º 33', 'Costa Nova do Prado', '3830-453 Gafanha da Encarnação'],
  mapsUrl: 'https://maps.app.goo.gl/jPNnNp3Fzqf5zzkm8',
  classSite: 'https://classevouga.pt',
};

export const LEGAL = {
  privacy: 'https://classevouga.pt/politica-de-privacidade/',
  terms: 'https://classevouga.pt/termos-e-condicoes/',
  cookies: 'https://classevouga.pt/politica-de-cookies/',
  complaints: 'https://www.livroreclamacoes.pt/Inicio/',
};

export const PHOTO_CREDIT = 'Helder Caixinha (@hlittlebox)';

// ---------------------------------------------------------------- photos

/** Photos from the 2026 Nationals album, numbered 001–368 in shooting order. */
export const GALLERY_COUNT = 368;
const pad = (n: number) => String(n).padStart(3, '0');
export const photo = (n: number) => `/photos/vouga2026-${pad(n)}.webp`;
export const photoSmall = (n: number) => `/photos/vouga2026-${pad(n)}-sm.webp`;

/** Background photo of each page hero. */
export const pageHeroes = {
  home: photo(312),
  championship: photo(46),
  programme: photo(52),
  fleet: photo(31),
  sailors: photo(57),
  faq: photo(109),
  venue: photo(6),
  logistics: photo(14),
  accommodation: photo(16),
  news: photo(26),
  gallery: photo(148),
  partners: photo(145),
  contact: photo(100),
  sponsorship: photo(92),
  documents: photo(49),
} as const;

export const images = {
  homeBoats: photo(23),
  homeRia: photo(113),
  championship: photo(44),
  venueCostaNova: photo(15),
  venueClub: photo(12),
  venueRia: photo(34),
  newsFallback: photo(21),
};

// ---------------------------------------------------------------- stats

export const stats: { value: Bi; label: Bi }[] = [
  { value: { pt: '80 anos', en: '80 years' }, label: { pt: 'de Classe Vouga', en: 'of the Vouga class' } },
  { value: { pt: '29 barcos', en: '29 boats' }, label: { pt: 'registados na classe', en: 'registered in the class' } },
  { value: { pt: 'Desde 2005', en: 'Since 2005' }, label: { pt: 'APCV', en: 'APCV' } },
  { value: { pt: 'Ria de Aveiro', en: 'Ria de Aveiro' }, label: { pt: 'campo de regatas', en: 'racing area' } },
];

// ---------------------------------------------------------------- programme

export type ProgrammeType = 'official' | 'racing' | 'social';

export interface ProgrammeItem {
  day: Bi;
  time?: string;
  type: ProgrammeType;
  title: Bi;
}

export const programmeTypeLabels: Record<ProgrammeType, Bi> = {
  official: { pt: 'Oficial', en: 'Official' },
  racing: { pt: 'Regatas', en: 'Racing' },
  social: { pt: 'Social', en: 'Social' },
};

export const programmeTypeClasses: Record<ProgrammeType, string> = {
  racing: 'bg-sea text-paper',
  official: 'bg-ink text-paper',
  social: 'bg-accent text-abyss',
};

/** Provisional programme, following the usual format of the Nationals. [A CONFIRMAR] */
export const programme: ProgrammeItem[] = [
  { day: { pt: 'Dia 1', en: 'Day 1' }, type: 'official', title: { pt: 'Confirmação de inscrições e controlo de equipamento', en: 'Registration and equipment check' } },
  { day: { pt: 'Dia 1', en: 'Day 1' }, type: 'official', title: { pt: 'Reunião de timoneiros', en: "Skippers' briefing" } },
  { day: { pt: 'Dia 1', en: 'Day 1' }, type: 'racing', title: { pt: 'Regatas', en: 'Racing' } },
  { day: { pt: 'Dia 2', en: 'Day 2' }, type: 'racing', title: { pt: 'Regatas', en: 'Racing' } },
  { day: { pt: 'Dia 2', en: 'Day 2' }, type: 'social', title: { pt: 'Jantar dos velejadores', en: "Sailors' dinner" } },
  { day: { pt: 'Dia 3', en: 'Day 3' }, type: 'racing', title: { pt: 'Regatas', en: 'Racing' } },
  { day: { pt: 'Dia 3', en: 'Day 3' }, type: 'social', title: { pt: 'Entrega de prémios', en: 'Prize-giving' } },
];

// ---------------------------------------------------------------- 2026 season (for context)

/** The 2026 season on the Ria de Aveiro, as published by the APCV. */
export const season2026: { date: Bi; title: Bi }[] = [
  { date: { pt: '9–10 maio 2026', en: '9–10 May 2026' }, title: { pt: '1.ª Prova de Apuramento Nacional', en: '1st National Qualifier' } },
  { date: { pt: '10 junho 2026', en: '10 June 2026' }, title: { pt: 'Troféu Classe Vouga', en: 'Vouga Class Trophy' } },
  { date: { pt: '27–28 junho 2026', en: '27–28 June 2026' }, title: { pt: '2.ª Prova de Apuramento Nacional', en: '2nd National Qualifier' } },
  { date: { pt: '11–12 julho 2026', en: '11–12 July 2026' }, title: { pt: 'Campeonato Regional', en: 'Regional Championship' } },
  { date: { pt: 'Agosto 2026', en: 'August 2026' }, title: { pt: 'Campeonato Nacional', en: 'National Championship' } },
];

// ---------------------------------------------------------------- FAQ

export const faqs: { q: Bi; a: Bi }[] = [
  {
    q: { pt: 'Quando é o Campeonato Nacional 2027?', en: 'When are the 2027 Nationals?' },
    a: {
      pt: 'As datas ainda não foram anunciadas. Serão publicadas neste site, no Anúncio de Regata e nos canais da APCV.',
      en: 'The dates have not been announced yet. They will be published on this site, in the Notice of Race and on the APCV channels.',
    },
  },
  {
    q: { pt: 'Quem pode participar?', en: 'Who can take part?' },
    a: {
      pt: 'Barcos da Classe Vouga e tripulações com licença desportiva da Federação Portuguesa de Vela válida. As condições exatas de elegibilidade e de apuramento constam do Anúncio de Regata. [A CONFIRMAR]',
      en: 'Vouga class boats and crews holding a valid Portuguese Sailing Federation licence. The exact eligibility and qualification rules are set out in the Notice of Race. [TBC]',
    },
  },
  {
    q: { pt: 'Há provas de apuramento?', en: 'Are there qualifying events?' },
    a: {
      pt: 'Em 2026 realizaram-se duas Provas de Apuramento Nacional, em maio e em junho. O calendário de apuramento para 2027 será anunciado pela APCV. [A CONFIRMAR]',
      en: 'In 2026 there were two National Qualifiers, in May and June. The 2027 qualifying calendar will be announced by the APCV. [TBC]',
    },
  },
  {
    q: { pt: 'Como faço a inscrição?', en: 'How do I enter?' },
    a: {
      pt: 'As inscrições abrem com a publicação do Anúncio de Regata. Até lá, pode manifestar interesse por email para classevouga.dir@gmail.com.',
      en: 'Entries open when the Notice of Race is published. Until then, you can register your interest by email at classevouga.dir@gmail.com.',
    },
  },
  {
    q: { pt: 'Onde decorre o campeonato?', en: 'Where does the championship take place?' },
    a: {
      pt: 'No Clube de Vela da Costa Nova, na Costa Nova do Prado, com regatas na Ria de Aveiro.',
      en: 'At the Clube de Vela da Costa Nova, in Costa Nova do Prado, with racing on the Ria de Aveiro.',
    },
  },
  {
    q: { pt: 'Posso trazer o meu barco por estrada?', en: 'Can I bring my boat by road?' },
    a: {
      pt: 'Sim. A informação sobre rampa, grua, parque de barcos e estacionamento de atrelados será publicada na página de Logística. [A CONFIRMAR]',
      en: 'Yes. Information on the slipway, crane, boat park and trailer parking will be published on the Logistics page. [TBC]',
    },
  },
];

// ---------------------------------------------------------------- fleet

export interface Boat {
  name: string;
  sail: string;
  builder: string;
  year?: number;
}

/** Vouga class boats as listed on classevouga.pt. The class has 29 registered boats in total. */
export const fleet: Boat[] = [
  { name: 'Zinda', sail: 'POR-008', builder: 'Costa Nova', year: 1942 },
  { name: 'Celta', sail: 'POR-022', builder: 'Brigada Naval', year: 1960 },
  { name: 'Jezebel', sail: 'P-13', builder: 'Brigada Naval' },
  { name: 'Gavião', sail: 'POR-100', builder: 'Ria Marine' },
  { name: 'Raquel', sail: 'POR-101', builder: 'Ria Marine', year: 1985 },
  { name: 'Beatriz', sail: 'POR-102', builder: 'Ria Marine', year: 2006 },
  { name: 'Xanda', sail: 'POR-103', builder: 'Ria Marine' },
  { name: 'OLI', sail: 'POR-104', builder: 'Ria Marine', year: 2005 },
  { name: 'Frigga', sail: 'POR-107', builder: 'Ria Marine', year: 2007 },
  { name: 'Wonderful 50', sail: 'POR-108', builder: 'Costa Nova', year: 2007 },
  { name: 'Ana Maria', sail: 'POR-110', builder: 'Costa Nova', year: 2008 },
  { name: 'Susan', sail: 'POR-112', builder: 'Costa Nova', year: 2008 },
  { name: 'H2Oli', sail: 'POR-113', builder: 'Costa Nova', year: 2009 },
  { name: 'Alma Grande', sail: 'POR-114', builder: 'Costa Nova', year: 2010 },
  { name: 'Jocas', sail: 'POR-116', builder: 'Costa Nova', year: 2015 },
  { name: 'Sofia', sail: 'POR-117', builder: 'Costa Nova', year: 2017 },
  { name: 'Mille e Tree', sail: 'POR-118', builder: 'Costa Nova', year: 2021 },
  { name: 'Calipso', sail: 'POR-119', builder: 'Costa Nova', year: 2022 },
  { name: 'Maria Mar Concha', sail: 'POR-120', builder: 'Costa Nova', year: 2023 },
];

// ---------------------------------------------------------------- partners

export type PartnerGroup = 'organisation' | 'institutional' | 'gold' | 'silver' | 'bronze' | 'partner';

export interface Partner {
  name: string;
  group: PartnerGroup;
  logo: string;
  url?: string;
}

export const partnerGroupOrder: PartnerGroup[] = ['organisation', 'gold', 'silver', 'bronze', 'institutional', 'partner'];

export const partnerGroupLabels: Record<PartnerGroup, Bi> = {
  organisation: { pt: 'Organização', en: 'Organisers' },
  institutional: { pt: 'Entidades institucionais', en: 'Institutional' },
  gold: { pt: 'Patrocínio Ouro', en: 'Gold Sponsor' },
  silver: { pt: 'Patrocínio Prata', en: 'Silver Sponsor' },
  bronze: { pt: 'Patrocínio Bronze', en: 'Bronze Sponsor' },
  partner: { pt: 'Parceiros', en: 'Partners' },
};

/** Current APCV sponsors and partners (classevouga.pt). Sponsors of the 2027 edition: [A CONFIRMAR]. */
export const partners: Partner[] = [
  { name: 'Clube de Vela da Costa Nova', group: 'organisation', logo: '/partners/cvcn.png' },
  { name: 'Associação Portuguesa Classe Vouga', group: 'organisation', logo: '/brand/apcv-logo-dark.svg', url: 'https://classevouga.pt' },
  { name: 'OLI', group: 'gold', logo: '/partners/oli.png', url: 'https://oli.com' },
  { name: 'Lanidor', group: 'silver', logo: '/partners/lanidor.png', url: 'https://lanidor.com' },
  { name: 'Costa Verde', group: 'bronze', logo: '/partners/costa-verde.jpg' },
  { name: 'Federação Portuguesa de Vela', group: 'institutional', logo: '/partners/fpv.png' },
  { name: 'Associação Regional de Vela do Norte', group: 'institutional', logo: '/partners/arvn.png' },
  { name: 'Câmara Municipal de Ílhavo', group: 'institutional', logo: '/partners/cm-ilhavo.png' },
  { name: 'Estação Náutica · Município de Ílhavo', group: 'institutional', logo: '/partners/estacao-nautica-ilhavo.png' },
  { name: 'Porto de Aveiro', group: 'institutional', logo: '/partners/porto-de-aveiro.png' },
  { name: 'Eventoria Pro', group: 'partner', logo: '/partners/eventoria-pro.jpg' },
];

// ---------------------------------------------------------------- documents & results

export interface EventDocument {
  title: Bi;
  /** Path under /public/docs, e.g. '/docs/anuncio-de-regata-2027.pdf'. Empty until published. */
  url: string;
}

export const officialDocuments: EventDocument[] = [
  { title: { pt: 'Anúncio de Regata 2027', en: 'Notice of Race 2027' }, url: '' },
  { title: { pt: 'Instruções de Regata 2027', en: 'Sailing Instructions 2027' }, url: '' },
  { title: { pt: 'Formulário de inscrição', en: 'Entry form' }, url: '' },
];

export const results: EventDocument[] = [
  { title: { pt: 'Resultados 2027', en: '2027 Results' }, url: '' },
  { title: { pt: 'Resultados do Nacional 2026', en: '2026 Nationals results' }, url: '' },
];

// ---------------------------------------------------------------- news

export interface NewsItem {
  slug: string;
  category: Bi;
  date: string;
  cover: string;
  title: Bi;
  excerpt: Bi;
  /** Paragraphs of the article body. */
  body: { pt: string[]; en: string[] };
}

export const news: NewsItem[] = [
  {
    slug: 'nacional-2026-costa-nova',
    category: { pt: 'Regatas', en: 'Racing' },
    date: '2026-08-10',
    cover: photo(43),
    title: {
      pt: 'Nacional 2026: três dias de vela tradicional na Ria de Aveiro',
      en: '2026 Nationals: three days of traditional sailing on the Ria de Aveiro',
    },
    excerpt: {
      pt: 'A Costa Nova recebeu em agosto o Campeonato Nacional da Classe Vouga, organizado pelo Clube de Vela da Costa Nova.',
      en: 'Costa Nova hosted the Vouga Class National Championship in August, organised by the Clube de Vela da Costa Nova.',
    },
    body: {
      pt: [
        'O Campeonato Nacional da Classe Vouga 2026 decorreu em agosto de 2026 na Ria de Aveiro, com base no Clube de Vela da Costa Nova. Foi o ponto alto de uma temporada que incluiu duas Provas de Apuramento Nacional, o Troféu Classe Vouga e o Campeonato Regional.',
        'Durante três dias, tripulações de várias gerações disputaram regatas entre a Costa Nova e a Barra, com o cenário dos palheiros riscados e da Ponte da Barra como pano de fundo. Barcos históricos e unidades construídas nos últimos anos partilharam a mesma linha de partida, o que mostra bem a vitalidade da classe.',
        'O fotógrafo Helder Caixinha (@hlittlebox) acompanhou o campeonato e o seu álbum, com 368 fotografias, pode ser visto na Galeria deste site.',
        'Os resultados oficiais serão publicados na página de Resultados. [A CONFIRMAR]',
      ],
      en: [
        'The 2026 Vouga Class National Championship took place in August 2026 on the Ria de Aveiro, based at the Clube de Vela da Costa Nova. It was the highlight of a season that included two National Qualifiers, the Vouga Class Trophy and the Regional Championship.',
        "Over three days, crews from several generations raced between Costa Nova and Barra, with Costa Nova's striped houses and the Barra bridge as a backdrop. Historic boats and recently built ones shared the same start line, a clear sign of how alive the class is.",
        "Photographer Helder Caixinha (@hlittlebox) covered the championship, and his 368-photo album can be seen in this site's Gallery.",
        'The official results will be published on the Results page. [TBC]',
      ],
    },
  },
  {
    slug: 'apcv-20-anos',
    category: { pt: 'Associação', en: 'Association' },
    date: '2025-11-22',
    cover: photo(5),
    title: { pt: 'APCV celebra 20 anos ao leme da tradição', en: 'APCV celebrates 20 years at the helm of tradition' },
    excerpt: {
      pt: 'Fundada a 17 de novembro de 2005, a Associação Portuguesa Classe Vouga assinalou duas décadas a preservar e a fazer navegar os Vougas.',
      en: 'Founded on 17 November 2005, the Associação Portuguesa Classe Vouga marked two decades of preserving and sailing the Vougas.',
    },
    body: {
      pt: [
        'A Associação Portuguesa Classe Vouga (APCV) foi fundada a 17 de novembro de 2005 por um grupo de velejadores apaixonados, com o objetivo de preservar, promover e dinamizar a classe Vouga, um barco com raízes na tradição náutica portuguesa.',
        'Ao longo de vinte anos, a associação trabalhou na recuperação e manutenção dos Vougas, organizou regatas, formou velejadores e reuniu proprietários e entusiastas à volta da classe. Hoje conta com 29 embarcações registadas.',
        'A celebração dos 20 anos realizou-se a 22 de novembro de 2025.',
      ],
      en: [
        'The Associação Portuguesa Classe Vouga (APCV) was founded on 17 November 2005 by a group of passionate sailors, to preserve, promote and grow the Vouga class, a boat rooted in Portuguese nautical tradition.',
        'Over twenty years the association has worked on restoring and maintaining the Vougas, organised regattas, trained sailors and brought owners and enthusiasts together around the class. Today it has 29 registered boats.',
        'The 20th anniversary celebration took place on 22 November 2025.',
      ],
    },
  },
  {
    slug: 'classe-vouga-80-anos-nauticampo-2025',
    category: { pt: 'Classe', en: 'Class' },
    date: '2025-03-31',
    cover: photo(4),
    title: { pt: 'Classe Vouga assinala 80 anos na Nauticampo 2025', en: 'The Vouga class marks 80 years at Nauticampo 2025' },
    excerpt: {
      pt: 'A Classe Vouga esteve presente na Nauticampo 2025, na FIL, em Lisboa, para celebrar oito décadas de história.',
      en: 'The Vouga class took part in Nauticampo 2025 at FIL, Lisbon, to celebrate eight decades of history.',
    },
    body: {
      pt: [
        'A Classe Vouga marcou presença na Nauticampo 2025, que decorreu entre 26 e 30 de março na FIL, em Lisboa, assinalando de forma especial os seus 80 anos de história.',
        'Reconhecida pelo seu desenho clássico e pela sua elegância, a classe surgiu há oito décadas e continua a ser uma das mais tradicionais da vela portuguesa, com forte presença na Ria de Aveiro.',
      ],
      en: [
        'The Vouga class took part in Nauticampo 2025, held from 26 to 30 March at FIL in Lisbon, marking its 80 years of history.',
        'Known for its classic design and elegance, the class appeared eight decades ago and remains one of the most traditional in Portuguese sailing, with a strong presence on the Ria de Aveiro.',
      ],
    },
  },
];
