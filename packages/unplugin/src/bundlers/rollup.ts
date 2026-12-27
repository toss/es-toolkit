import { esToolkit } from '../plugin/esToolkit.ts';

export type { Options } from '../types/Options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in Rollup.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/rollup';
 *
 * const plugins = [esToolkit()];
 */
const plugin: typeof esToolkit.rollup = esToolkit.rollup;

export default plugin;
