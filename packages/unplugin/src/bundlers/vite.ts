import { esToolkit } from '../plugin/esToolkit.ts';

export type { Options } from '../types/Options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in Vite.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/vite';
 *
 * const plugins = [esToolkit()];
 */
export default esToolkit.vite as typeof esToolkit.vite;
