import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { ContaPage } from '../../../../components/conta/ContaPage';
import { SessaoAtual } from '../../../../components/conta/SessaoAtual';
import { EVENT } from '../../../../content/site';
import { LANG_COOKIE, parseLang } from '../../../../lang';

export async function generateMetadata(): Promise<Metadata> {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return { title: `${lang === 'pt' ? 'As minhas inscrições' : 'My entries'} | Campeonato Nacional Classe Vouga ${EVENT.edition}` };
}

/** Placeholder until task 10 lists the account's Inscrições here. Behind login (proxy.ts). */
export default async function Page() {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  const pt = lang === 'pt';
  return (
    <ContaPage kicker={pt ? 'Inscrições' : 'Entries'} title={pt ? 'As minhas inscrições' : 'My entries'}>
      <SessaoAtual />
    </ContaPage>
  );
}
