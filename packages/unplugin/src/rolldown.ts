import { esToolkit } from './index.ts';

export type { Options } from './options.ts';

/**
 * Replaces Lodash with `es-toolkit/compat`, and rewrites es-toolkit imports to per-function subpaths, in Rolldown.
 *
 * @example
 * import esToolkit from '@es-toolkit/unplugin/rolldown';
 *
 * const plugins = [esToolkit()];
 */
const plugin: typeof esToolkit.rolldown = esToolkit.rolldown;

export default plugin;
