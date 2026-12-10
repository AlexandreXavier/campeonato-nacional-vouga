import { v } from 'convex/values';
import { internalMutation, query } from './_generated/server';
import { eOrganizador, exigirOrganizador, normalizarEmail } from './permissoes';

/** Whether the signed-in account is an Organizador. Drives the /admin screen; never a substitute for exigirOrganizador. */
export const souOrganizador = query({
  args: {},
  handler: async (ctx) => eOrganizador(ctx),
});

/** Every Organizador's email (Organizadores only). */
export const listar = query({
  args: {},
  handler: async (ctx) => {
    await exigirOrganizador(ctx);
    const linhas = await ctx.db.query('organizadores').collect();
    return linhas.map((l) => l.email).sort();
  },
});

/** npx convex run [--prod] organizadores:conceder '{"email":"…"}' */
export const conceder = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normal = normalizarEmail(email);
    const existente = await ctx.db
      .query('organizadores')
      .withIndex('by_email', (q) => q.eq('email', normal))
      .unique();
    if (existente) return `${normal} já é Organizador`;
    await ctx.db.insert('organizadores', { email: normal });
    return `${normal} passou a Organizador`;
  },
});

/** npx convex run [--prod] organizadores:retirar '{"email":"…"}' */
export const retirar = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normal = normalizarEmail(email);
    const existente = await ctx.db
      .query('organizadores')
      .withIndex('by_email', (q) => q.eq('email', normal))
      .unique();
    if (!existente) return `${normal} não era Organizador`;
    await ctx.db.delete(existente._id);
    return `${normal} deixou de ser Organizador`;
  },
});
