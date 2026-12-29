import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  regatas: defineTable({ owner: v.string(), snapshot: v.string() }).index('by_owner', ['owner']),
});
