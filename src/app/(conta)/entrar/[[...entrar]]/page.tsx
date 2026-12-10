import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { SignIn } from '@clerk/nextjs';
import { ContaPage } from '../../../../components/conta/ContaPage';
import { SIGN_IN_PATH } from '../../../../components/conta/rotas';
import { EVENT } from '../../../../content/site';
import { LANG_COOKIE, parseLang } from '../../../../lang';

export async function generateMetadata(): Promise<Metadata> {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return { title: `${lang === 'pt' ? 'Entrar' : 'Sign in'} | Campeonato Nacional Classe Vouga ${EVENT.edition}` };
}

/** Sign in or create an account on one screen: email code or Google. */
export default async function Page() {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  const pt = lang === 'pt';
  return (
    <ContaPage kicker={pt ? 'Conta' : 'Account'} title={pt ? 'Entrar' : 'Sign in'}>
      <div className="flex justify-center">
        <SignIn routing="path" path={SIGN_IN_PATH} withSignUp fallbackRedirectUrl="/inscricoes/minhas" />
      </div>
    </ContaPage>
  );
}
