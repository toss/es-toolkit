import type { UnpluginOptions } from 'unplugin';
import { toFilePath } from '../../utils/toFilePath.ts';

export function createEsbuildOptions(): NonNullable<UnpluginOptions['esbuild']> {
  let loaders: Record<string, any> = {};

  return {
    onLoadFilter: /\.[cm]?[jt]sx?$/,
    config(options) {
      loaders = options.loader ?? {};
    },
    loader(_, id) {
      const extension = /\.\w+$/.exec(toFilePath(id))?.[0] ?? '.js';

      // Users may set a loader for an extension, such as `{ '.js': 'jsx' }`.
      return loaders[extension] ?? extension.replace(/^\.[cm]?/, '');
    },
  };
}
