import { esToolkit } from '../plugin/esToolkit.ts';

export type { Options } from '../types/Options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in Rsbuild.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/rsbuild';
 *
 * const plugins = [esToolkit()];
 */
const plugin: typeof esToolkit.rsbuild = esToolkit.rsbuild;

export default plugin;
