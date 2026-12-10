import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  // Accounts with the Organizador permission (APCV team), by verified email, lower-case.
  // Granted and removed by hand: see README, "Permissão de Organizador".
  organizadores: defineTable({ email: v.string() }).index('by_email', ['email']),
});
