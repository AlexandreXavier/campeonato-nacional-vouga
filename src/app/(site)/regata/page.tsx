import { cookies } from 'next/headers';
import { LANG_COOKIE, parseLang } from '../../../lang';
import Regata from '../../../regata/Regata';
import '../../../regata/regata.css';

export async function generateMetadata() {
  const pt = parseLang((await cookies()).get(LANG_COOKIE)?.value) === 'pt';
  return { title: (pt ? 'Regata virtual' : 'Virtual race') + ' · Costa Nova | Nacional Classe Vouga' };
}
export default function RegataPage() {
  return <Regata />;
}
