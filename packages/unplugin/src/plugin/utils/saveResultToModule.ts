import type { TransformResult } from '../../transform/types/TransformResult.ts';
import type { CompiledModule } from '../types/CompiledModule.ts';

// webpack and Rspack store `buildInfo` in the persistent cache, and do not transform a cached module again.
export function saveResultToModule(context: any, { keptLodash, usesCompatObject }: TransformResult) {
  const module: CompiledModule | undefined = context.getNativeBuildContext?.()?.loaderContext?._module;

  if (module?.buildInfo == null || (keptLodash.length === 0 && !usesCompatObject)) {
    return;
  }

  module.buildInfo.esToolkit = { keptLodash, usesCompatObject };
}
