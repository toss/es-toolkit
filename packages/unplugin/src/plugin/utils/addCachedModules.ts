import type { Report } from '../../report/Report.ts';
import type { CompiledModule } from '../types/CompiledModule.ts';

export function addCachedModules(compiler: any, report: Report) {
  compiler.hooks.thisCompilation.tap('es-toolkit', (compilation: any) => {
    compilation.hooks.finishModules.tap('es-toolkit', (modules: Iterable<CompiledModule>) => {
      for (const { resource, buildInfo } of modules) {
        if (resource != null && buildInfo?.esToolkit != null) {
          report.addModule(resource, buildInfo.esToolkit);
        }
      }
    });
  });
}
