import { formatCompatObject } from './formatCompatObject.ts';
import { formatKeptLodash } from './formatKeptLodash.ts';
import type { Options } from '../types/Options.ts';

interface ModuleReport {
  keptLodash: string[];
  usesCompatObject: boolean;
}

export class Report {
  private keptLodashById = new Map<string, string[]>();
  private compatObjectIds = new Set<string>();
  private hasChanged = false;

  addModule(id: string, { keptLodash, usesCompatObject }: ModuleReport) {
    const previousKeptLodash = this.keptLodashById.get(id) ?? [];

    // A module that no longer uses Lodash is not worth another warning.
    if (keptLodash.length > 0 && keptLodash.join() !== previousKeptLodash.join()) {
      this.hasChanged = true;
    }

    if (usesCompatObject && !this.compatObjectIds.has(id)) {
      this.hasChanged = true;
    }

    this.keptLodashById.delete(id);
    this.compatObjectIds.delete(id);

    if (keptLodash.length > 0) {
      this.keptLodashById.set(id, keptLodash);
    }

    if (usesCompatObject) {
      this.compatObjectIds.add(id);
    }
  }

  getMessages(onUnsupported: Options['onUnsupported'] = 'warn') {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (onUnsupported === 'ignore') {
      return { errors, warnings };
    }

    if (this.keptLodashById.size > 0 && onUnsupported === 'error') {
      errors.push(formatKeptLodash(this.keptLodashById));
    }

    if (this.keptLodashById.size > 0 && onUnsupported === 'warn' && this.hasChanged) {
      warnings.push(formatKeptLodash(this.keptLodashById));
    }

    if (this.compatObjectIds.size > 0 && this.hasChanged) {
      warnings.push(formatCompatObject(this.compatObjectIds));
    }

    return { errors, warnings };
  }

  markAsShown() {
    this.hasChanged = false;
  }
}
