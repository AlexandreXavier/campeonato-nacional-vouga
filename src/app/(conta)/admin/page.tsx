import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { ContaPage } from '../../../components/conta/ContaPage';
import { SessaoAtual } from '../../../components/conta/SessaoAtual';
import { EVENT } from '../../../content/site';
import { LANG_COOKIE, parseLang } from '../../../lang';

export async function generateMetadata(): Promise<Metadata> {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return { title: `${lang === 'pt' ? 'Organização' : 'Organisers'} | Campeonato Nacional Classe Vouga ${EVENT.edition}` };
}

/** Placeholder until task 07 adds the Organizador permission and the panel. Behind login (proxy.ts). */
export default async function Page() {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  const pt = lang === 'pt';
  return (
    <ContaPage kicker={pt ? 'Organização' : 'Organisers'} title={pt ? 'Painel' : 'Dashboard'}>
      <SessaoAtual />
    </ContaPage>
  );
}
