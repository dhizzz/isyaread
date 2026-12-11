import { defineConfig } from 'vitest/config';

// One `pnpm test` runs every project. The web project keeps its own config because it needs jsdom and React.
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'scripts',
          environment: 'node',
          include: ['scripts/**/*.test.ts', 'content/**/*.test.ts'],
        },
      },
      'web/vitest.config.ts',
    ],
  },
});
