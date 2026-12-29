import { auth } from '@clerk/nextjs/server';
import { fetchMutation, fetchQuery } from 'convex/nextjs';
import { api } from '../../../../convex/_generated/api';
import { decode } from '../../../regata/course';
const headers = { 'Cache-Control': 'private, no-store' };
async function session() {
  const user = await auth();
  return user.userId ? user.getToken({ template: 'convex' }) : null;
}
export async function GET() {
  const token = await session();
  if (!token) return Response.json([], { headers, status: 401 });
  return Response.json(await fetchQuery(api.regatas.biblioteca, {}, { token }), { headers });
}
export async function POST(req: Request) {
  if (req.headers.get('origin') !== new URL(req.url).origin || req.headers.get('content-type') !== 'application/json')
    return new Response(null, { status: 403 });
  const token = await session();
  if (!token) return new Response(null, { status: 401 });
  const snapshot = await req.json().catch(() => null);
  if (typeof snapshot !== 'string' || !decode(snapshot)) return new Response(null, { status: 400 });
  await fetchMutation(api.regatas.guardar, { snapshot }, { token });
  return new Response(null, { status: 204 });
}
