import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { SponsorshipPage } from '../../../views/SponsorshipPage';
import { EVENT } from '../../../content/site';
import { LANG_COOKIE, parseLang } from '../../../lang';

export async function generateMetadata(): Promise<Metadata> {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return { title: `${lang === 'pt' ? 'Patrocínio' : 'Sponsorship'} | Campeonato Nacional Classe Vouga ${EVENT.edition}` };
}

export default function Page() {
  return <SponsorshipPage />;
}
