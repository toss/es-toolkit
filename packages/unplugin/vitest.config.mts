import { defineConfig } from 'vitest/config';
import packageJson from './package.json' with { type: 'json' };
import integrationConfig from './vitest.integration.config.mts';

export default defineConfig({
  test: {
    name: packageJson.name,
    include: ['src/**/*.spec.ts'],
    exclude: integrationConfig.test?.include,
    watch: false,
  },
});
