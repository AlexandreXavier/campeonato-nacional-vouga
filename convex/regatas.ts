import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

export const biblioteca = query({
  args: {},
  returns: v.array(v.string()),
  handler: async (ctx) => {
    const user = await ctx.auth.getUserIdentity();
    if (!user) return [];
    const rows = await ctx.db
      .query('regatas')
      .withIndex('by_owner', (q) => q.eq('owner', user.tokenIdentifier))
      .order('desc')
      .take(50);
    return rows.map((row) => row.snapshot);
  },
});
export const guardar = mutation({
  args: { snapshot: v.string() },
  returns: v.null(),
  handler: async (ctx, { snapshot }) => {
    const user = await ctx.auth.getUserIdentity();
    if (!user || snapshot.length > 6000 || !/^[-_a-zA-Z0-9]+$/.test(snapshot)) throw Error('Invalid request');
    const owner = user.tokenIdentifier;
    const rows = await ctx.db
      .query('regatas')
      .withIndex('by_owner', (q) => q.eq('owner', owner))
      .order('desc')
      .take(50);
    if (rows.some((row) => row.snapshot === snapshot)) return null;
    if (rows.length === 50) await ctx.db.delete(rows[49]._id);
    await ctx.db.insert('regatas', { owner, snapshot });
    return null;
  },
});
