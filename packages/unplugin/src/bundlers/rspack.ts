import { esToolkit } from '../plugin/esToolkit.ts';

export type { Options } from '../types/Options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in Rspack.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/rspack';
 *
 * const plugins = [esToolkit()];
 */
export default esToolkit.rspack as typeof esToolkit.rspack;
