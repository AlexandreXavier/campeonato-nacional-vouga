import { defineConfig } from 'vitest/config';

// Convex function tests (convex-test) run in the same edge runtime as the Convex backend.
export default defineConfig({
  test: {
    include: ['convex/**/*.test.ts'],
    environment: 'edge-runtime',
  },
});
