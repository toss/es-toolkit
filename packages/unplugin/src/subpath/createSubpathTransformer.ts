import { isPlaceholder } from '../compat/isPlaceholder.ts';
import { loadManifest } from '../manifest/loadManifest.ts';
import { createPackageFilter } from '../manifest/utils/createPackageFilter.ts';
import { getPackageDirectory } from '../manifest/utils/getPackageDirectory.ts';
import { createImportTransformer } from '../transform/createImportTransformer.ts';
import type { Transformer } from '../transform/types/Transformer.ts';
import type { FilePattern } from '../types/FilePattern.ts';
import { toFilePath } from '../utils/toFilePath.ts';

interface SubpathTransformerOptions {
  include?: { files?: readonly FilePattern[] };
  exclude?: { files?: readonly FilePattern[]; functionNames?: readonly string[] };
}

/**
 * Creates a transformer that rewrites imports from `es-toolkit` to the subpath of each function.
 *
 * It rewrites `es-toolkit`, its categories such as `es-toolkit/array`, and `es-toolkit/compat`. Names that es-toolkit
 * does not export, and functions in `exclude.functionNames`, stay at the original path.
 *
 * Files in `node_modules` are not changed, unless `exclude.files` is given. Packages that have their own version of
 * es-toolkit are never changed, since an older version may not have the subpaths.
 *
 * @param {SubpathTransformerOptions} options - The files and the functions to rewrite.
 * @returns {Transformer} A function that takes a module, and returns the new code with its source map, or `null`
 * if nothing changed.
 *
 * @example
 * const transform = createSubpathTransformer();
 *
 * transform({ id: '/app/main.js', code: `import { chunk } from 'es-toolkit';` })?.code;
 * // Returns: `import { chunk } from 'es-toolkit/array/chunk';`
 *
 * transform({ id: '/app/main.js', code: `import { chunk } from 'es-toolkit/compat';` })?.code;
 * // Returns: `import chunk from 'es-toolkit/compat/chunk';`
 *
 * transform({ id: '/app/node_modules/recharts/index.js', code: `import { chunk } from 'es-toolkit';` });
 * // Returns: null
 */
export function createSubpathTransformer({ include, exclude }: SubpathTransformerOptions = {}): Transformer {
  const manifest = loadManifest();
  const excludedFunctionNames = new Set(exclude?.functionNames);
  const usesProjectPackage = createPackageFilter(getPackageDirectory());

  const transform = createImportTransformer({
    include,
    exclude: { files: [...(exclude?.files ?? [/\/node_modules\//]), /\/node_modules\/es-toolkit\//] },
    sourcePattern: /^es-toolkit(?:\/|$)/,
    isNamespace(source, name) {
      return manifest.has(source) && (name === '*' || (name === 'default' && source === 'es-toolkit/compat'));
    },
    replace(source, name) {
      if (excludedFunctionNames.has(name)) {
        return null;
      }

      return manifest.get(source)?.get(name) ?? null;
    },
    isPlaceholder(_, name, argument) {
      return name === 'default' && isPlaceholder(argument);
    },
  });

  return function transformSubpaths(module) {
    const output = transform(module);

    return output != null && usesProjectPackage(toFilePath(module.id)) ? output : null;
  };
}
