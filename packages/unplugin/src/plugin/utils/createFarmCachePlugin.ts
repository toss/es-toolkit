import path from 'node:path';
import type { UnpluginOptions } from 'unplugin';
import type { LodashReport } from '../../lodash/LodashReport.ts';
import type { LodashUsage } from '../../lodash/types/LodashUsage.ts';
import type { Options } from '../../types/Options.ts';

interface FarmCachePluginOptions {
  options: Options;
  report: LodashReport;
  cachedUsageById: Map<string, LodashUsage>;
}

/**
 * Creates a plugin that keeps the Lodash usage of each module in the persistent cache of Farm, because Farm does not
 * transform a cached module again.
 *
 * It reads the usage of the previous build into `cachedUsageById`, and removes a module from it when Farm transforms
 * the module again. It also makes Farm drop the cache when the options change.
 *
 * @param {FarmCachePluginOptions} options - The options of the user, the report to save, and the map to fill.
 * @returns {UnpluginOptions} A plugin that only works in Farm.
 *
 * @example
 * const cachedUsageById = new Map();
 * const plugin = createFarmCachePlugin({ options: {}, report, cachedUsageById });
 *
 * // After Farm loads the cache of a build where `/app/node_modules/a/index.js` needed `_.chain`:
 * cachedUsageById.get('/app/node_modules/a/index.js');
 * // Returns: { keptLodash: ['_.chain'], usesCompatObject: false }
 */
export function createFarmCachePlugin({ options, report, cachedUsageById }: FarmCachePluginOptions): UnpluginOptions {
  let root = process.cwd();

  return {
    name: 'es-toolkit:farm-cache',
    enforce: 'pre',
    // Without a filter, this also sees a module that no longer imports Lodash.
    transform(_, id) {
      cachedUsageById.delete(id);

      return null;
    },
    farm: {
      config(config: any) {
        if (config.compilation?.persistentCache === false) {
          return {};
        }

        const cacheKey = JSON.stringify(options, (_, value) => (value instanceof RegExp ? String(value) : value));

        return { compilation: { persistentCache: { envs: { '@es-toolkit/unplugin': cacheKey } } } };
      },
      configResolved(config: any) {
        root = config.root ?? root;
      },
      pluginCacheLoaded: {
        async executor(bytes: number[]) {
          const usages: Array<[string, LodashUsage]> = JSON.parse(Buffer.from(bytes).toString());

          for (const [relativeId, usage] of usages) {
            cachedUsageById.set(path.join(root, relativeId), usage);
          }
        },
      },
      writePluginCache: {
        async executor() {
          const usages: Array<[string, LodashUsage]> = [];

          for (const [id, usage] of new Map([...cachedUsageById, ...report.getModules()])) {
            if (usage.keptLodash.length > 0 || usage.usesCompatObject) {
              // Farm also uses the cache after the project moves to another directory.
              usages.push([path.relative(root, id), usage]);
            }
          }

          return [...Buffer.from(JSON.stringify(usages))];
        },
      },
    },
  };
}
