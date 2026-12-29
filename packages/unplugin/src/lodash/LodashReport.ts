import type { LodashUsage } from './types/LodashUsage.ts';
import { formatCompatObject } from './utils/formatCompatObject.ts';
import { formatKeptLodash } from './utils/formatKeptLodash.ts';
import type { Options } from '../types/Options.ts';

/**
 * Collects the code that still needs Lodash in each module, and turns it into messages for the bundler.
 *
 * @example
 * const report = new LodashReport();
 * const transform = createLodashTransformer({ report });
 *
 * transform({ id: '/app/main.js', code: `import _ from 'lodash';\n_.chain([1]);` });
 *
 * report.getModule('/app/main.js');
 * // Returns: { keptLodash: ['_.chain'], usesCompatObject: false }
 */
export class LodashReport {
  private usageById = new Map<string, LodashUsage>();
  private hasChanged = false;

  addModule(id: string, usage: LodashUsage) {
    const previousUsage = this.usageById.get(id);

    // A module that no longer uses Lodash is not worth another warning.
    if (usage.keptLodash.length > 0 && usage.keptLodash.join() !== previousUsage?.keptLodash.join()) {
      this.hasChanged = true;
    }

    if (usage.usesCompatObject && !previousUsage?.usesCompatObject) {
      this.hasChanged = true;
    }

    this.usageById.set(id, usage);
  }

  getModule(id: string) {
    return this.usageById.get(id);
  }

  getModules() {
    return [...this.usageById];
  }

  getMessages({ unsupportedLodash = 'warn' }: Options['checks'] = {}) {
    const errors: string[] = [];
    const warnings: string[] = [];
    const modules = this.getModules();
    const keptModules = modules.filter(([, x]) => x.keptLodash.length > 0);
    const compatObjectModules = modules.filter(([, x]) => x.usesCompatObject);

    if (unsupportedLodash === 'ignore') {
      return { errors, warnings };
    }

    if (keptModules.length > 0 && unsupportedLodash === 'error') {
      errors.push(formatKeptLodash(keptModules));
    }

    if (keptModules.length > 0 && unsupportedLodash === 'warn' && this.hasChanged) {
      warnings.push(formatKeptLodash(keptModules));
    }

    if (compatObjectModules.length > 0 && this.hasChanged) {
      warnings.push(formatCompatObject(compatObjectModules));
    }

    return { errors, warnings };
  }

  markAsShown() {
    this.hasChanged = false;
  }
}
