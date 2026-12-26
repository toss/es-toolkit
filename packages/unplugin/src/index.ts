import { createUnplugin, type UnpluginInstance, type UnpluginOptions } from 'unplugin';
import { cleanId } from './core/ast.ts';
import { createMessage, Report } from './core/report.ts';
import { IMPORT_HINT, type TransformResult } from './core/transform.ts';
import { createTransformer, type Transformer } from './core/transformer.ts';
import type { Options } from './options.ts';

export type { FilePattern, Options } from './options.ts';

const NAME = 'es-toolkit';
// Ids that start with `\0` belong to other plugins, and hold no code of the user.
const SCRIPT = /^[^\0?]+\.[cm]?[jt]sx?(?:\?|$)/;
/** Files that are JavaScript only after another plugin compiles them. */
const COMPONENT = /^[^\0?]+\.(?:vue|svelte|astro)(?:\?|$)/;
const COMPONENT_STYLE = /[?&]type=style\b/;

type EsbuildLoader = Extract<NonNullable<NonNullable<UnpluginOptions['esbuild']>['loader']>, string>;

/** The parts of the build context that Rollup, Rolldown, and Vite add to it. */
interface RollupContext {
  warn(message: string): void;
  error(message: string): never;
}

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
export const esToolkit: UnpluginInstance<Options | undefined, true> = createUnplugin((options = {}, meta) => {
  const { onUnsupported = 'warn', subpathImports = true } = options;
  const transformer = createTransformer(options);
  const report = new Report();
  // The dev server of Vite changes these. It does not transform dependencies, so it runs Lodash as it is.
  const scope = { lodash: true };
  const componentScope = { lodash: true, isEnabled: true };

  const scripts: UnpluginOptions = {
    name: NAME,
    // Run on the original code. Other plugins and loaders may turn `import` into `require` in ways that are hard to read.
    enforce: 'pre',
    transform: createTransformHook(SCRIPT, transformer, scope, report),

    buildEnd(this: unknown) {
      // esbuild takes messages from its own hook below.
      if (meta.framework !== 'esbuild') {
        showMessages(this, report.flush(onUnsupported));
      }
    },

    esbuild: createEsbuildOptions(build => {
      build.onEnd(() => {
        const { errors, warnings } = report.flush(onUnsupported);

        return { errors: errors.map(text => ({ text })), warnings: warnings.map(text => ({ text })) };
      });
    }),

    webpack: compiler => readFromModules(compiler, report),
    rspack: compiler => readFromModules(compiler, report),

    vite: {
      config(_, { command }) {
        if (command !== 'serve' || !subpathImports) {
          return;
        }

        // The dev server scans the original code for dependencies to optimize, so it would find `es-toolkit` instead of
        // the subpaths that the browser requests. It would optimize again and reload the page when it notices them.
        const optimizer = createOptimizerPlugin(transformer);
        // Vite 8 optimizes dependencies with Rolldown, and earlier versions with esbuild.
        const isRolldown = (this as { meta?: { rolldownVersion?: string } } | undefined)?.meta?.rolldownVersion != null;

        if (isRolldown) {
          return { optimizeDeps: { rolldownOptions: { plugins: [optimizer.rolldown()] } } };
        }

        // With esbuild, no plugin can change the scripts of components before they are scanned. Leave them alone,
        // so that the browser requests what the scan found.
        componentScope.isEnabled = false;

        return { optimizeDeps: { esbuildOptions: { plugins: [optimizer.esbuild()] } } };
      },
      configResolved({ command }) {
        scope.lodash = command === 'build';
        componentScope.lodash = command === 'build';
      },
    },
  };

  // These bundlers do not run other plugins on the result of a plugin, so a component never reaches this one as code.
  if (meta.framework === 'esbuild' || meta.framework === 'bun') {
    return [scripts];
  }

  const components: UnpluginOptions = {
    name: `${NAME}:components`,
    // Without `enforce`, it runs after the plugin that compiles the component, if that one comes first in the list.
    transform: createTransformHook(COMPONENT, transformer, componentScope, report),
  };

  return [scripts, components];
});

export default esToolkit;

function createTransformHook(
  id: RegExp | RegExp[],
  transformer: Transformer,
  scope: { lodash: boolean; isEnabled?: boolean },
  report: Report | null
): UnpluginOptions['transform'] {
  return {
    filter: { id: { include: id, exclude: COMPONENT_STYLE }, code: IMPORT_HINT },
    handler(code, id) {
      if (scope.isEnabled === false) {
        return;
      }

      const result = transformer(code, id, scope);

      if (result != null && report != null) {
        report.add(id, result);
        saveToModule(this, result);
      }

      return result?.output;
    },
  };
}

/** Creates the plugin that rewrites subpaths while Vite looks for dependencies to optimize. */
function createOptimizerPlugin(transformer: Transformer): UnpluginInstance<undefined, false> {
  return createUnplugin(() => ({
    name: `${NAME}:optimize-deps`,
    // The scripts of a component are scanned as `virtual-module:/src/App.vue?id=0`.
    transform: createTransformHook([SCRIPT, COMPONENT], transformer, { lodash: false }, null),
    esbuild: createEsbuildOptions(),
  }));
}

/** Keeps the loaders that the user set in the esbuild options, such as `{ '.js': 'jsx' }`. */
function createEsbuildOptions(
  setup?: NonNullable<UnpluginOptions['esbuild']>['setup']
): NonNullable<UnpluginOptions['esbuild']> {
  let loaders: Record<string, EsbuildLoader> = {};

  return {
    onLoadFilter: /\.[cm]?[jt]sx?$/,
    config(options) {
      loaders = (options.loader ?? {}) as Record<string, EsbuildLoader>;
    },
    loader(_, id) {
      const extension = /\.\w+$/.exec(cleanId(id))?.[0] ?? '.js';

      return loaders[extension] ?? (extension.replace(/^\.[cm]?/, '') as EsbuildLoader);
    },
    setup,
  };
}

/** The parts of a webpack or Rspack module that hold data of plugins. */
interface CompiledModule {
  resource?: string;
  buildInfo?: { esToolkit?: Pick<TransformResult, 'keptLodash' | 'usesCompatObject'> };
}

/**
 * Saves what could not be replaced to the module of webpack or Rspack.
 *
 * With a persistent cache, a module is not transformed again in the next build. `buildInfo` is stored in the cache, so
 * the next build still knows that the module uses Lodash.
 */
function saveToModule(context: unknown, { keptLodash, usesCompatObject }: TransformResult): void {
  const { getNativeBuildContext } = context as {
    getNativeBuildContext?: () => { loaderContext?: { _module?: CompiledModule } };
  };
  const buildInfo = getNativeBuildContext?.()?.loaderContext?._module?.buildInfo;

  if (buildInfo != null && (keptLodash.length > 0 || usesCompatObject)) {
    buildInfo.esToolkit = { keptLodash, usesCompatObject };
  }
}

/** Reads what `saveToModule` saved, once every module is ready. */
function readFromModules(compiler: unknown, report: Report): void {
  interface Compilation {
    hooks: { finishModules: { tap(name: string, callback: (modules: Iterable<CompiledModule>) => void): void } };
  }
  const { hooks } = compiler as {
    hooks: { thisCompilation: { tap(name: string, callback: (compilation: Compilation) => void): void } };
  };

  hooks.thisCompilation.tap(NAME, compilation => {
    compilation.hooks.finishModules.tap(NAME, modules => {
      for (const { resource, buildInfo } of modules) {
        if (resource != null && buildInfo?.esToolkit != null) {
          report.add(resource, buildInfo.esToolkit);
        }
      }
    });
  });
}

function showMessages(context: unknown, { errors, warnings }: { errors: string[]; warnings: string[] }): void {
  const { getNativeBuildContext, warn, error } = context as Partial<RollupContext> & {
    getNativeBuildContext?: () => { compilation?: { errors: Error[]; warnings: Error[] } };
  };
  const compilation = getNativeBuildContext?.()?.compilation;

  if (compilation != null) {
    compilation.warnings.push(...warnings.map(createMessage));
    compilation.errors.push(...errors.map(createMessage));
    return;
  }

  for (const message of warnings) {
    if (warn != null) {
      warn.call(context, message);
    } else {
      console.warn(message);
    }
  }

  if (errors.length > 0) {
    if (error != null) {
      error.call(context as RollupContext, errors.join('\n'));
    }
    throw createMessage(errors.join('\n'));
  }
}
