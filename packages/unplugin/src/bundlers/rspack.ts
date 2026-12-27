import { esToolkit } from '../plugin/esToolkit.ts';

export type { Options } from '../types/Options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat` in Rspack. With `transform.modularizeImports: true`, it also rewrites
 * es-toolkit imports to per-function subpaths.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/rspack';
 *
 * const plugins = [esToolkit()];
 */
export default esToolkit.rspack as typeof esToolkit.rspack;
