import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { GamePage } from '../../../views/GamePage';
import { EVENT } from '../../../content/site';
import { LANG_COOKIE, parseLang } from '../../../lang';

export async function generateMetadata(): Promise<Metadata> {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return { title: `${lang === 'pt' ? 'Jogo' : 'Game'} | Campeonato Nacional Classe Vouga ${EVENT.edition}` };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ treino?: string }> }) {
  if ((await searchParams).treino === '1') {
    const { default: Practice } = await import('../../../regata/Practice');
    return <Practice helmMode />;
  }
  return <GamePage />;
}
