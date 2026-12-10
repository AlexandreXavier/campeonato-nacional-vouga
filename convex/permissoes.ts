import { ConvexError } from 'convex/values';
import type { QueryCtx } from './_generated/server';

type Ctx = Pick<QueryCtx, 'auth' | 'db'>;

export const normalizarEmail = (email: string) => email.trim().toLowerCase();

/** The session's email, only if the identity provider verified it; otherwise null. */
export async function emailVerificado(ctx: Ctx): Promise<string | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity?.email || identity.emailVerified !== true) return null;
  return normalizarEmail(identity.email);
}

export async function eOrganizador(ctx: Ctx): Promise<boolean> {
  const email = await emailVerificado(ctx);
  if (email === null) return false;
  const linha = await ctx.db
    .query('organizadores')
    .withIndex('by_email', (q) => q.eq('email', email))
    .unique();
  return linha !== null;
}

/** Call first in every Organizador function: the check lives on the server, not only in the UI. */
export async function exigirOrganizador(ctx: Ctx): Promise<void> {
  if (!(await eOrganizador(ctx))) throw new ConvexError({ codigo: 'SEM_PERMISSAO' });
}
