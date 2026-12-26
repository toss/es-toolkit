import { loadManifest } from '../../src/core/manifest.ts';
import { transformModule, type TransformOptions, type TransformResult } from '../../src/core/transform.ts';

/**
 * Runs the transformer on a module with the default options.
 */
export function transform(code: string, options: Partial<TransformOptions> & { id?: string } = {}): TransformResult {
  const { id = '/app/main.js', ...rest } = options;

  return transformModule(code, id, {
    manifest: loadManifest(),
    lodash: true,
    subpathImports: true,
    excludeFunctions: new Set(),
    ...rest,
  });
}

/**
 * Runs the transformer and returns the new code, or the original code if nothing changed.
 */
export function rewrite(code: string, options: Partial<TransformOptions> & { id?: string } = {}): string {
  return transform(code, options).output?.code ?? code;
}
