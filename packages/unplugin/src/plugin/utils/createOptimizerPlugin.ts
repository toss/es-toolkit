import { createUnplugin } from 'unplugin';
import { createEsbuildOptions } from './createEsbuildOptions.ts';
import { createSubpathTransformer } from '../../subpath/createSubpathTransformer.ts';

export function createOptimizerPlugin() {
  const transform = createSubpathTransformer();

  return createUnplugin(() => ({
    name: 'es-toolkit:optimize-deps',
    transform: {
      filter: {
        id: {
          // Vite scans the script of a component as `virtual-module:/src/App.vue?id=0`.
          include: /^[^\0?]+\.(?:[cm]?[jt]sx?|vue|svelte|astro)(?:\?|$)/,
          exclude: /[?&]type=style\b/,
        },
        code: /['"`]es-toolkit/,
      },
      handler(code, id) {
        return transform({ id, code });
      },
    },
    esbuild: createEsbuildOptions(),
  }));
}
