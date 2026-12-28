import { fleet } from '../../../content/site';

export const dynamic = 'force-static';

/** The game in `public/jogo-regata/` imports the boats from here, so it always matches the /frota page. */
export function GET() {
  return new Response(`export const FROTA = ${JSON.stringify(fleet)};\n`, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
}
