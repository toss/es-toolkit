import { defineConfig } from 'vitest/config';
import packageJson from './package.json' with { type: 'json' };

export default defineConfig({
  test: {
    name: packageJson.name,
    include: ['src/**/*.spec.ts'],
    watch: false,
  },
});
