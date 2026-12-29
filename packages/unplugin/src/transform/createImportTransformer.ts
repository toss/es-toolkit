import { replaceImports } from './replaceImports.ts';
import type { ImportReplacement } from './types/ImportReplacement.ts';
import type { KeptImport } from './types/KeptImport.ts';
import type { ReplaceImportsOptions } from './types/ReplaceImportsOptions.ts';
import type { Transformer } from './types/Transformer.ts';
import { createFileFilter } from './utils/createFileFilter.ts';
import type { FilePattern } from '../types/FilePattern.ts';
import { toFilePath } from '../utils/toFilePath.ts';

interface ImportTransformerOptions extends ReplaceImportsOptions {
  include?: { files?: readonly FilePattern[] };
  exclude?: { files?: readonly FilePattern[] };
  onResult?: (id: string, result: { keptImports: KeptImport[]; replacedNamespaces: ImportReplacement[] }) => void;
}

/**
 * Creates a transformer that replaces the imports of a library, one function at a time.
 *
 * It looks at every `import`, `export … from`, and `require` whose source matches `sourcePattern`:
 *
 * - `import { a } from 'library'` imports what `replace('library', 'a')` returns. If it returns `null`, `a` stays.
 * - `import * as library from 'library'` with `library.a()` does the same, if `isNamespace('library', '*')` is `true`.
 *   When the object itself is used, as in `fn(library)`, it becomes what `replaceNamespace('library')` returns.
 * - `import a from 'library/a'` imports from the path that `replaceModule('library/a')` returns.
 *
 * Files that `include.files` does not match, or that `exclude.files` matches, are not changed.
 *
 * @param {ImportTransformerOptions} options - The files to transform, and how to replace an import.
 * @returns {Transformer} A function that takes a module, and returns the new code with its source map, or `null`
 * if nothing changed.
 *
 * @example
 * const transform = createImportTransformer({
 *   exclude: { files: [/node_modules/] },
 *   sourcePattern: /^library$/,
 *   isNamespace: (source, name) => name === '*',
 *   replace: (source, name) => ({ path: `library/${name}`, imported: 'default' }),
 * });
 *
 * transform({ id: '/app/main.js', code: `import { a, b as c } from 'library';` })?.code;
 * // Returns: `import a from 'library/a'; import c from 'library/b';`
 *
 * transform({ id: '/app/node_modules/package/index.js', code: `import { a } from 'library';` });
 * // Returns: null
 */
export function createImportTransformer(options: ImportTransformerOptions): Transformer {
  const { include, exclude, onResult } = options;
  const isIncluded = createFileFilter(include?.files, exclude?.files);

  return function transform(module) {
    if (!isIncluded(toFilePath(module.id))) {
      return null;
    }

    const { output, keptImports, replacedNamespaces } = replaceImports(module, options);

    onResult?.(module.id, { keptImports, replacedNamespaces });

    return output;
  };
}
