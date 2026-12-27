import type { LodashReport } from '../../lodash/LodashReport.ts';
import type { LodashUsage } from '../../lodash/types/LodashUsage.ts';

export function addFarmCachedModules(context: any, cachedUsageById: Map<string, LodashUsage>, report: LodashReport) {
  const farm = context.getNativeBuildContext().context;

  for (const [id, usage] of cachedUsageById) {
    // The cache also has modules that the project no longer imports.
    if (farm.viteGetModuleById(id) != null) {
      report.addModule(id, usage);
    }
  }
}
