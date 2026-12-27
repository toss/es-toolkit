import { transformModule } from './transformModule.ts';
import { createFileFilter } from './utils/createFileFilter.ts';
import { loadManifest } from '../manifest/loadManifest.ts';
import type { Options } from '../types/Options.ts';
import { toFilePath } from '../utils/toFilePath.ts';

const SKIPPED_PACKAGES = /\/node_modules\/(?:lodash|lodash-es|lodash\.\w+|es-toolkit)\//;

export function createTransformer(options: Options) {
  const { subpathImports = true, include, exclude, excludeFunctions = [] } = options;
  const isIncluded = createFileFilter(include, exclude);
  const excludedFunctions = new Set(excludeFunctions);

  return (code: string, id: string, { lodash }: { lodash: boolean }) => {
    const file = toFilePath(id);

    if (SKIPPED_PACKAGES.test(file)) {
      return null;
    }

    const shouldReplaceLodash = lodash && isIncluded(file);
    const shouldRewriteSubpaths = subpathImports && !file.includes('/node_modules/');

    if (!shouldReplaceLodash && !shouldRewriteSubpaths) {
      return null;
    }

    return transformModule(code, id, {
      manifest: loadManifest(),
      lodash: shouldReplaceLodash,
      subpathImports: shouldRewriteSubpaths,
      excludeFunctions: excludedFunctions,
    });
  };
}
