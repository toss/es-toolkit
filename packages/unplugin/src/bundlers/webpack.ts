import { esToolkit } from '../plugin/esToolkit.ts';

export type { Options } from '../types/Options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in webpack.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/webpack';
 *
 * const plugins = [esToolkit()];
 */
const plugin: typeof esToolkit.webpack = esToolkit.webpack;

export default plugin;
