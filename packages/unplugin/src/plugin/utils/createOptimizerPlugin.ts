import { createUnplugin } from 'unplugin';
import { createEsbuildOptions } from './createEsbuildOptions.ts';
import { IMPORT_HINT } from '../../constants/patterns.ts';
import { createTransformer } from '../../transform/createTransformer.ts';
import type { Options } from '../../types/Options.ts';

export function createOptimizerPlugin(options: Options) {
  const transform = createTransformer(options);

  return createUnplugin(() => ({
    name: 'es-toolkit:optimize-deps',
    transform: {
      filter: {
        id: {
          // Vite scans the script of a component as `virtual-module:/src/App.vue?id=0`.
          include: /^[^\0?]+\.(?:[cm]?[jt]sx?|vue|svelte|astro)(?:\?|$)/,
          exclude: /[?&]type=style\b/,
        },
        code: IMPORT_HINT,
      },
      handler(code, id) {
        return transform(code, id, { lodash: false })?.output;
      },
    },
    esbuild: createEsbuildOptions(),
  }));
}
