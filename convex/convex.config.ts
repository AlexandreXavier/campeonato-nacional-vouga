import { defineApp } from 'convex/server';
import { v } from 'convex/values';

const app = defineApp({
  env: {
    // Clerk Frontend API URL of the instance that signs the tokens (dev and prod both point at it for now).
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
  },
});

export default app;
