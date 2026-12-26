import { esToolkit } from './index.ts';

export type { Options } from './options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in Vite.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/vite';
 *
 * const plugins = [esToolkit()];
 */
const plugin: typeof esToolkit.vite = esToolkit.vite;

export default plugin;
