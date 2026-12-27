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
const plugin: typeof esToolkit.rspack = esToolkit.rspack;

export default plugin;
