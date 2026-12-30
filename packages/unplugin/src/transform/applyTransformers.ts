import { SourceMap } from 'magic-string';
import remapping from '@jridgewell/remapping';
import type { Transformer } from './types/Transformer.ts';
import type { Module } from '../types/Module.ts';

/**
 * Passes a module through transformers in order, and returns the last code with a source map to the original code.
 *
 * @param {Transformer[]} transformers - The transformers to apply. Each one takes the code of the one before it.
 * @param {Module} module - The module to transform.
 * @returns The new code with its source map, or `null` if no transformer changed the code.
 *
 * @example
 * const transformA = createImportTransformer({ ...options, sourcePattern: /^a$/ });
 * const transformB = createImportTransformer({ ...options, sourcePattern: /^b$/ });
 *
 * const module = { id: '/app/main.js', code: `import { x } from 'a';\nimport { y } from 'b';` };
 *
 * applyTransformers([transformA, transformB], module)?.code;
 * // Returns: `import x from 'a/x';\nimport y from 'b/y';`
 */
export function applyTransformers(transformers: readonly Transformer[], module: Module) {
  let output: ReturnType<Transformer> = null;

  for (const transform of transformers) {
    const next = transform({ id: module.id, code: output?.code ?? module.code });

    if (next == null) {
      continue;
    }

    if (output == null) {
      output = next;
      continue;
    }

    const map = remapping([next.map as any, output.map as any], () => null);

    output = { code: next.code, map: new SourceMap(map as any) };
  }

  return output;
}
