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
const plugin: typeof esToolkit.bun = esToolkit.bun;

export default plugin;
