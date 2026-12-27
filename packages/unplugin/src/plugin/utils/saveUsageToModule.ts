import type { LodashUsage } from '../../lodash/types/LodashUsage.ts';
import type { CompiledModule } from '../types/CompiledModule.ts';

// webpack and Rspack store `buildInfo` in the persistent cache, and do not transform a cached module again.
export function saveUsageToModule(context: any, usage: LodashUsage | undefined) {
  const module: CompiledModule | undefined = context.getNativeBuildContext?.()?.loaderContext?._module;

  if (module?.buildInfo == null || usage == null) {
    return;
  }

  if (usage.keptLodash.length > 0 || usage.usesCompatObject) {
    module.buildInfo.esToolkit = usage;
  }
}
