import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['test/setup/no-network.ts'],
    // Undo a test's own vi.stubGlobal('fetch', ...) so the network guard comes back.
    unstubGlobals: true,
    restoreMocks: true,
  },
});
