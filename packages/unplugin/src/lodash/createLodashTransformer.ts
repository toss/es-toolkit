import type { LodashReport } from './LodashReport.ts';
import { getLodashFunctionName } from './utils/getLodashFunctionName.ts';
import { isPlaceholder } from '../compat/isPlaceholder.ts';
import { loadManifest } from '../manifest/loadManifest.ts';
import { createPackageFilter } from '../manifest/utils/createPackageFilter.ts';
import { getPackageDirectory } from '../manifest/utils/getPackageDirectory.ts';
import { createImportTransformer } from '../transform/createImportTransformer.ts';
import type { Transformer } from '../transform/types/Transformer.ts';
import type { FilePattern } from '../types/FilePattern.ts';
import { toFilePath } from '../utils/toFilePath.ts';

interface LodashTransformerOptions {
  include?: { files?: readonly FilePattern[] };
  exclude?: { files?: readonly FilePattern[]; functionNames?: readonly string[] };
  report?: LodashReport;
}

/**
 * Creates a transformer that replaces Lodash with `es-toolkit/compat`.
 *
 * It rewrites `lodash`, `lodash-es`, `lodash/{function}`, and `lodash.{function}` to `es-toolkit/compat/{function}`.
 * Functions in `exclude.functionNames`, and code that `es-toolkit/compat` does not support, such as `_.chain`, stay in
 * Lodash. The files of Lodash and es-toolkit are never changed.
 *
 * Packages that have their own version of es-toolkit also keep Lodash, since an older version may not have
 * `es-toolkit/compat/{function}`. They are added to the report.
 *
 * @param {LodashTransformerOptions} options - The files and the functions to replace, and the report that collects the
 * code that still needs Lodash.
 * @returns {Transformer} A function that takes a module, and returns the new code with its source map, or `null`
 * if nothing changed.
 *
 * @example
 * const transform = createLodashTransformer({ exclude: { functionNames: ['cloneDeep'] } });
 *
 * transform({ id: '/app/main.js', code: `import { chunk, cloneDeep } from 'lodash';` })?.code;
 * // Returns: `import chunk from 'es-toolkit/compat/chunk'; import { cloneDeep } from 'lodash';`
 *
 * transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.chunk([1, 2], 1);` })?.code;
 * // Returns: `import __esToolkit_chunk from 'es-toolkit/compat/chunk';\n__esToolkit_chunk([1, 2], 1);`
 */
export function createLodashTransformer({ include, exclude, report }: LodashTransformerOptions = {}): Transformer {
  const excludedFunctionNames = new Set(exclude?.functionNames);
  const compatSubpaths = new Map(loadManifest().get('es-toolkit/compat'));
  const nameByPackageName = new Map([...compatSubpaths.keys()].map(x => [`lodash.${x.toLowerCase()}`, x]));
  const usesProjectPackage = createPackageFilter(getPackageDirectory());

  for (const name of excludedFunctionNames) {
    compatSubpaths.delete(name);
  }

  const transform = createImportTransformer({
    include,
    exclude: { files: [...(exclude?.files ?? []), /\/node_modules\/(?:lodash|lodash-es|lodash\.\w+|es-toolkit)\//] },
    sourcePattern: /^lodash(?:-es)?(?:[./]|$)/,
    isNamespace(source, name) {
      return /^lodash(?:-es)?$/.test(source) && (name === 'default' || name === '*');
    },
    replace(_, name) {
      return compatSubpaths.get(name) ?? null;
    },
    replaceModule(source) {
      const name = getLodashFunctionName(source, nameByPackageName);

      if (name == null) {
        return null;
      }

      return compatSubpaths.get(name)?.path ?? null;
    },
    replaceNamespace() {
      return { path: 'es-toolkit/compat', imported: 'default' };
    },
    isPlaceholder(_, __, argument) {
      return isPlaceholder(argument);
    },
    onResult(id, { keptImports, replacedNamespaces }) {
      const keptLodash = new Set<string>();

      for (const { source, name, text } of keptImports) {
        const functionName = name ?? getLodashFunctionName(source ?? '', nameByPackageName);

        if (functionName == null || !excludedFunctionNames.has(functionName)) {
          keptLodash.add(text);
        }
      }

      report?.addModule(id, { keptLodash: [...keptLodash], usesCompatObject: replacedNamespaces.length > 0 });
    },
  });

  return function transformLodash(module) {
    const output = transform(module);

    if (output == null || usesProjectPackage(toFilePath(module.id))) {
      return output;
    }

    const keptLodash = ['(the package has its own version of es-toolkit)'];

    report?.addModule(module.id, { keptLodash, usesCompatObject: false });

    return null;
  };
}
