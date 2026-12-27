import { esToolkit } from '../plugin/esToolkit.ts';

export type { Options } from '../types/Options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in Farm.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/farm';
 *
 * const plugins = [esToolkit()];
 */
export default esToolkit.farm as typeof esToolkit.farm;
