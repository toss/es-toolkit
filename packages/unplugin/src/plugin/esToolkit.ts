import { createUnplugin, type UnpluginInstance, type UnpluginOptions } from 'unplugin';
import { addCachedModules } from './utils/addCachedModules.ts';
import { createEsbuildOptions } from './utils/createEsbuildOptions.ts';
import { createOptimizerPlugin } from './utils/createOptimizerPlugin.ts';
import { saveResultToModule } from './utils/saveResultToModule.ts';
import { showMessages } from './utils/showMessages.ts';
import { IMPORT_HINT } from '../constants/patterns.ts';
import { Report } from '../report/Report.ts';
import { createTransformer } from '../transform/createTransformer.ts';
import type { Options } from '../types/Options.ts';

const SCRIPT = /^[^\0?]+\.[cm]?[jt]sx?(?:\?|$)/;
const COMPONENT = /^[^\0?]+\.(?:vue|svelte|astro)(?:\?|$)/;
const COMPONENT_STYLE = /[?&]type=style\b/;

/**
 * Creates the plugin for every bundler. Each bundler also has its own entry point, such as
 * `@es-toolkit/unplugin/vite`.
 *
 * The plugin does two things:
 *
 * - It replaces `lodash`, `lodash-es`, and `lodash.*` with `es-toolkit/compat`, in your code and in `node_modules`.
 * - It rewrites imports from `es-toolkit` to per-function subpaths, in your code.
 *
 * @example
 * import { esToolkit } from '@es-toolkit/unplugin';
 *
 * esToolkit.vite({ excludeFunctions: ['cloneDeep'] });
 */
export const esToolkit: UnpluginInstance<Options | undefined, true> = createUnplugin((options = {}, { framework }) => {
  const { subpathImports = true, onUnsupported } = options;
  const transform = createTransformer(options);
  const report = new Report();

  let shouldReplaceLodash = true;
  let shouldRewriteComponents = true;

  const scriptPlugin: UnpluginOptions = {
    name: 'es-toolkit',
    enforce: 'pre',
    transform: {
      filter: { id: SCRIPT, code: IMPORT_HINT },
      handler(code, id) {
        const result = transform(code, id, { lodash: shouldReplaceLodash });

        if (result == null) {
          return;
        }

        report.addModule(id, result);
        saveResultToModule(this, result);

        return result.output;
      },
    },
    buildEnd() {
      if (framework === 'esbuild') {
        return;
      }

      const messages = report.getMessages(onUnsupported);

      report.markAsShown();
      showMessages(this, messages);
    },
    esbuild: {
      ...createEsbuildOptions(),
      setup(build) {
        build.onEnd(() => {
          const { errors, warnings } = report.getMessages(onUnsupported);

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
        if (command !== 'serve' || !subpathImports) {
          return;
        }

        const optimizerPlugin = createOptimizerPlugin(options);

        if ((this as any)?.meta?.rolldownVersion != null) {
          return { optimizeDeps: { rolldownOptions: { plugins: [optimizerPlugin.rolldown()] } } };
        }

        // Before Vite 8, the scan does not run plugins on components, so it cannot find their subpaths.
        shouldRewriteComponents = false;

        return { optimizeDeps: { esbuildOptions: { plugins: [optimizerPlugin.esbuild()] } } };
      },
      configResolved({ command }) {
        shouldReplaceLodash = command === 'build';
      },
    },
  };

  if (framework === 'esbuild' || framework === 'bun') {
    return [scriptPlugin];
  }

  const componentPlugin: UnpluginOptions = {
    name: 'es-toolkit:components',
    transform: {
      filter: { id: { include: COMPONENT, exclude: COMPONENT_STYLE }, code: IMPORT_HINT },
      handler(code, id) {
        const result = shouldRewriteComponents ? transform(code, id, { lodash: shouldReplaceLodash }) : null;

        if (result == null) {
          return;
        }

        report.addModule(id, result);
        saveResultToModule(this, result);

        return result.output;
      },
    },
  };

  return [scriptPlugin, componentPlugin];
});
