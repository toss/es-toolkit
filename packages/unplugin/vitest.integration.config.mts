import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'src/bundlers/*.spec.ts',
      'src/index.spec.ts',
      'src/manifest/utils/readManifest.spec.ts',
      'src/manifest/utils/readPrebuiltManifest.spec.ts',
      'src/next/next-loader.spec.ts',
    ],
    setupFiles: ['src/bundlers/matchers/setup.ts'],
    testTimeout: 120_000,
    hookTimeout: 120_000,
    watch: false,
  },
});
