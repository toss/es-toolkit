import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'docs',
    include: ['.markdownlint/**/*.spec.mjs'],
    watch: false,
  },
});
