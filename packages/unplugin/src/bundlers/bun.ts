import { esToolkit } from '../plugin/esToolkit.ts';

export type { Options } from '../types/Options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in Bun.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/bun';
 *
 * const plugins = [esToolkit()];
 */
export default esToolkit.bun as typeof esToolkit.bun;
