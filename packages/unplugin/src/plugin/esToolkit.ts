import { createUnplugin, type UnpluginInstance, type UnpluginOptions } from 'unplugin';
import { addCachedModules } from './utils/addCachedModules.ts';
import { addFarmCachedModules } from './utils/addFarmCachedModules.ts';
import { createEsbuildOptions } from './utils/createEsbuildOptions.ts';
import { createFarmCachePlugin } from './utils/createFarmCachePlugin.ts';
import { createOptimizerPlugin } from './utils/createOptimizerPlugin.ts';
import { saveUsageToModule } from './utils/saveUsageToModule.ts';
import { showMessages } from './utils/showMessages.ts';
import { IMPORT_HINT } from '../constants/patterns.ts';
import { createLodashTransformer } from '../lodash/createLodashTransformer.ts';
import { LodashReport } from '../lodash/LodashReport.ts';
import type { LodashUsage } from '../lodash/types/LodashUsage.ts';
import { createSubpathTransformer } from '../subpath/createSubpathTransformer.ts';
import { applyTransformers } from '../transform/applyTransformers.ts';
import type { Options } from '../types/Options.ts';

/**
 * Creates the plugin for every bundler. Each bundler also has its own entry point, such as
 * `@es-toolkit/unplugin/vite`.
 *
 * It replaces `lodash`, `lodash-es`, and `lodash.*` with `es-toolkit/compat`. With `transform.modularizeImports: true`,
 * it also rewrites imports from `es-toolkit` to per-function subpaths. Both apply to your code and to `node_modules`.
 *
 * @example
 * import { esToolkit } from '@es-toolkit/unplugin';
 *
 * esToolkit.vite({ exclude: { functionNames: ['cloneDeep'] } });
 */
export const esToolkit: UnpluginInstance<Options | undefined, true> = createUnplugin((options = {}, { framework }) => {
  const { transform: { replaceLodash = true, modularizeImports = false } = {}, include, exclude, checks } = options;
  const report = new LodashReport();
  const cachedUsageById = new Map<string, LodashUsage>();
  const subpathTransformers = modularizeImports ? [createSubpathTransformer({ include, exclude })] : [];
  const lodashTransformers = replaceLodash ? [createLodashTransformer({ include, exclude, report })] : [];

  let scriptTransformers = [...subpathTransformers, ...lodashTransformers];
  let componentTransformers = scriptTransformers;

  const scriptPlugin: UnpluginOptions = {
    name: 'es-toolkit',
    enforce: 'pre',
    transform: {
      filter: { id: /^[^\0?]+\.[cm]?[jt]sx?(?:\?|$)/, code: IMPORT_HINT },
      handler(code, id) {
        const output = applyTransformers(scriptTransformers, { id, code });

        saveUsageToModule(this, report.getModule(id));

        return output;
      },
    },
    buildEnd() {
      if (framework === 'esbuild') {
        return;
      }

      if (framework === 'farm') {
        addFarmCachedModules(this, cachedUsageById, report);
      }

      const messages = report.getMessages(checks);

      report.markAsShown();
      showMessages(this, messages);
    },
    esbuild: {
      ...createEsbuildOptions(),
      setup(build) {
        build.onEnd(() => {
          const { errors, warnings } = report.getMessages(checks);

          report.markAsShown();

          return { errors: errors.map(text => ({ text })), warnings: warnings.map(text => ({ text })) };
        });
      },
    },
    webpack(compiler) {
      addCachedModules(compiler, report);
    },
    rspack(compiler) {
      addCachedModules(compiler, report);
    },
    vite: {
      // Without this, Vite finds the subpaths only after the browser requests them, and reloads the page.
      config(_, { command }) {
        if (command !== 'serve' || !modularizeImports) {
          return;
        }

        const optimizerPlugin = createOptimizerPlugin({ include, exclude });

        if ((this as any)?.meta?.rolldownVersion != null) {
          return { optimizeDeps: { rolldownOptions: { plugins: [optimizerPlugin.rolldown()] } } };
        }

        // Before Vite 8, the scan does not run plugins on components, so it cannot find their subpaths.
        componentTransformers = [];

        return { optimizeDeps: { esbuildOptions: { plugins: [optimizerPlugin.esbuild()] } } };
      },
      configResolved({ command }) {
        if (command === 'serve') {
          scriptTransformers = scriptTransformers.filter(x => !lodashTransformers.includes(x));
          componentTransformers = componentTransformers.filter(x => !lodashTransformers.includes(x));
        }
      },
    },
  };

  if (framework === 'esbuild' || framework === 'bun') {
    return [scriptPlugin];
  }

  const componentPlugin: UnpluginOptions = {
    name: 'es-toolkit:components',
    transform: {
      filter: {
        id: { include: /^[^\0?]+\.(?:vue|svelte|astro)(?:\?|$)/, exclude: /[?&]type=style\b/ },
        code: IMPORT_HINT,
      },
      handler(code, id) {
        const output = applyTransformers(componentTransformers, { id, code });

        saveUsageToModule(this, report.getModule(id));

        return output;
      },
    },
  };

  if (framework === 'farm') {
    return [createFarmCachePlugin({ options, report, cachedUsageById }), scriptPlugin, componentPlugin];
  }

  return [scriptPlugin, componentPlugin];
});
