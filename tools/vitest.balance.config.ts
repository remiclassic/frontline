import { defineConfig } from 'vitest/config';

/** Simulated balance battles. Not part of `npm test`: run with `npm run balance` (takes several minutes). */
export default defineConfig({
  test: { environment: 'node', include: ['tools/**/*.sim.ts'], testTimeout: 3_600_000, pool: 'forks' },
});
