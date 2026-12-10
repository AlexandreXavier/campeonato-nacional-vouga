import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { ContaPage } from '../../../components/conta/ContaPage';
import { PainelAdmin } from '../../../components/conta/PainelAdmin';
import { EVENT } from '../../../content/site';
import { LANG_COOKIE, parseLang } from '../../../lang';

export async function generateMetadata(): Promise<Metadata> {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return { title: `${lang === 'pt' ? 'Organização' : 'Organisers'} | Campeonato Nacional Classe Vouga ${EVENT.edition}` };
}

/** Organizador dashboard. Behind login (proxy.ts); the Organizador check is in Convex (convex/permissoes.ts). */
export default async function Page() {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  const pt = lang === 'pt';
  return (
    <ContaPage kicker={pt ? 'Organização' : 'Organisers'} title={pt ? 'Painel' : 'Dashboard'}>
      <PainelAdmin />
    </ContaPage>
  );
}
