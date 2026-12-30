import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    vite: 'src/bundlers/vite.ts',
    rollup: 'src/bundlers/rollup.ts',
    rolldown: 'src/bundlers/rolldown.ts',
    webpack: 'src/bundlers/webpack.ts',
    rspack: 'src/bundlers/rspack.ts',
    rsbuild: 'src/bundlers/rsbuild.ts',
    esbuild: 'src/bundlers/esbuild.ts',
    bun: 'src/bundlers/bun.ts',
    farm: 'src/bundlers/farm.ts',
    next: 'src/next/withEsToolkit.ts',
    'next-loader': 'src/next/next-loader.ts',
  },
  format: 'esm',
  platform: 'node',
  target: 'node20.19',
  dts: true,
  clean: true,
  exports: false,
});
