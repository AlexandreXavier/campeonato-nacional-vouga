import { query } from './_generated/server';

/** The signed-in account as Convex sees it, or null without a session. */
export const eu = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) return null;
    return { nome: identity.name ?? null, email: identity.email ?? null };
  },
});
