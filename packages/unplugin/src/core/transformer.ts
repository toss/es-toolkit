import { cleanId } from './ast.ts';
import { createFileFilter } from './filter.ts';
import { loadManifest } from './manifest.ts';
import { transformModule, type TransformResult } from './transform.ts';
import type { Options } from '../options.ts';

/** Packages that the plugin never changes: Lodash itself, and es-toolkit. */
const SKIPPED_PACKAGES = /\/node_modules\/(?:lodash|lodash-es|lodash\.\w+|es-toolkit)\//;

/** Rewrites a module, or returns `null` if no option applies to it. */
export type Transformer = (code: string, id: string, scope: { lodash: boolean }) => TransformResult | null;

/**
 * Creates a function that rewrites modules with the options of the plugin.
 *
 * @param options - The options that the user passed.
 * @returns A function that rewrites a module. `scope.lodash` turns off the replacement of Lodash.
 */
export function createTransformer(options: Options): Transformer {
  const { subpathImports = true, include, exclude, excludeFunctions = [] } = options;
  const replacesLodashIn = createFileFilter(include, exclude);
  const excluded = new Set(excludeFunctions);

  return (code, id, scope) => {
    const file = cleanId(id);

    if (SKIPPED_PACKAGES.test(file)) {
      return null;
    }

    const lodash = scope.lodash && replacesLodashIn(file);
    const rewritesSubpaths = subpathImports && !file.includes('/node_modules/');

    if (!lodash && !rewritesSubpaths) {
      return null;
    }

    return transformModule(code, id, {
      manifest: loadManifest(),
      lodash,
      subpathImports: rewritesSubpaths,
      excludeFunctions: excluded,
    });
  };
}
