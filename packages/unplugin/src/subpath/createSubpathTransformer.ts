import { isPlaceholder } from '../compat/isPlaceholder.ts';
import { loadManifest } from '../manifest/loadManifest.ts';
import { createImportTransformer } from '../transform/createImportTransformer.ts';
import type { Transformer } from '../transform/types/Transformer.ts';

/**
 * Creates a transformer that rewrites imports from `es-toolkit` to the subpath of each function.
 *
 * It rewrites `es-toolkit`, its categories such as `es-toolkit/array`, and `es-toolkit/compat`. Names that es-toolkit
 * does not export stay at the original path. Files in `node_modules` are never changed.
 *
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
 */
export function createSubpathTransformer(): Transformer {
  const { entries } = loadManifest();

  return createImportTransformer({
    exclude: { files: [/\/node_modules\//] },
    sourcePattern: /^es-toolkit(?:\/|$)/,
    isNamespace(source, name) {
      return entries.has(source) && (name === '*' || (name === 'default' && source === 'es-toolkit/compat'));
    },
    replace(source, name) {
      return entries.get(source)?.get(name) ?? null;
    },
    isPlaceholder(_, name, argument) {
      return name === 'default' && isPlaceholder(argument);
    },
  });
}
