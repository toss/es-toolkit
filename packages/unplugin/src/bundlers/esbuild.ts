import { esToolkit } from '../plugin/esToolkit.ts';

export type { Options } from '../types/Options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in esbuild.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/esbuild';
 *
 * const plugins = [esToolkit()];
 */
export default esToolkit.esbuild as typeof esToolkit.esbuild;
