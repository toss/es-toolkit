import { defineConfig } from 'vitest/config';
import packageJson from './package.json' with { type: 'json' };

export default defineConfig({
  test: {
    name: packageJson.name,
    include: ['tests/**/*.spec.ts'],
    globalSetup: ['tests/utils/setup.ts'],
    watch: false,
  },
});
