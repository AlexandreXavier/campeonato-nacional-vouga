import { unstable_cache } from 'next/cache';
import { cadence, feeds, nowSeconds, type Feed } from '../../../../condicoes/data/model';
import { collect, FeedLimited } from '../../../../condicoes/data/sources';
import { enabled } from '../../../../condicoes/enabled';

export const maxDuration = 60;
// Only validated responses enter the shared cache. On revalidation failure Next retains the prior packet.
const readers = new Map(
  feeds.map((id) => [
    id,
    unstable_cache(
      async () => {
        const data = await collect(id);
        return { id, data, updated: nowSeconds() };
      },
      ['conditions-v1', id],
      { revalidate: cadence(id) },
    ),
  ]),
);
const inFlight = new Map<Feed, ReturnType<NonNullable<ReturnType<typeof readers.get>>>>();
const retryAt = new Map<Feed, number>();
function backoff(id: Feed, seconds: number) {
  return Response.json(
    { id, unavailable: true },
    {
      status: 503,
      headers: { 'Retry-After': String(seconds), 'Cache-Control': 'public, max-age=0, s-maxage=' + seconds },
    },
  );
}
export async function GET(_req: Request, { params }: { params: Promise<{ feed: string }> }) {
  const id = (await params).feed as Feed;
  const read = readers.get(id);
  if (!enabled || !read) return new Response(null, { status: 404 });
  const wait = (retryAt.get(id) ?? 0) - nowSeconds();
  if (wait > 0) return backoff(id, wait);
  try {
    const request = inFlight.get(id) ?? read().finally(() => inFlight.delete(id));
    inFlight.set(id, request);
    const packet = await request;
    // Don't cache the stale response while Next revalidates it in the background.
    const cache = nowSeconds() - packet.updated >= cadence(id) ? 'no-store' : 'public, max-age=30, s-maxage=60';
    return Response.json(packet, { headers: { 'Cache-Control': cache } });
  } catch (error) {
    console.warn('Condições', id, error instanceof Error ? error.message : 'unavailable');
    if (error instanceof FeedLimited) {
      retryAt.set(id, nowSeconds() + error.delay);
      return backoff(id, error.delay);
    }
    return Response.json({ id, unavailable: true }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
