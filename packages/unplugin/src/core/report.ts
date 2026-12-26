import path from 'node:path';
import { cleanId } from './ast.ts';
import type { TransformResult } from './transform.ts';

const PREFIX = '[@es-toolkit/unplugin]';

/**
 * Describes the code that keeps Lodash in the bundle.
 *
 * @param files - What uses Lodash, by file.
 * @returns A message with one line for each file.
 */
export function describeKeptLodash(files: ReadonlyMap<string, readonly string[]>): string {
  const lines = [...files].map(([id, names]) => `  ${relative(id)}: ${names.join(', ')}`);

  return [
    `${PREFIX} Lodash stays in the bundle, because es-toolkit/compat cannot replace this code:`,
    ...lines.sort(),
  ].join('\n');
}

/**
 * Describes the files that pull all of `es-toolkit/compat` into the bundle.
 *
 * @param ids - The ids of the modules.
 * @returns A message with one line for each file.
 */
export function describeCompatObject(ids: Iterable<string>): string {
  return [
    `${PREFIX} These files use the Lodash object as a value, as in \`fn(_)\` or \`_[name]\`. ` +
      'All of es-toolkit/compat is bundled for them, and functions that it does not support are `undefined`:',
    ...[...ids].map(id => `  ${relative(id)}`).sort(),
  ].join('\n');
}

/**
 * Creates an error to pass to a bundler. It has no stack, which would only point into this plugin.
 */
export function createMessage(text: string): Error {
  const error = new Error(text);
  error.stack = undefined;

  return error;
}

function relative(id: string): string {
  const file = path.relative(process.cwd(), cleanId(id)).replaceAll('\\', '/');

  // A file outside the current directory is easier to find by its full path.
  return file.startsWith('../../') ? cleanId(id) : file;
}

/**
 * Collects what the plugin could not replace while modules are transformed, to report it once when the build ends.
 */
export class Report {
  private readonly keptLodash = new Map<string, readonly string[]>();
  private readonly compatObjects = new Set<string>();
  private hasNews = false;

  /**
   * Records the result of a module. In watch mode, it replaces the previous result of the same module.
   */
  add(id: string, { keptLodash, usesCompatObject }: Pick<TransformResult, 'keptLodash' | 'usesCompatObject'>): void {
    if (keptLodash.length === 0) {
      this.keptLodash.delete(id);
    } else {
      this.hasNews ||= this.keptLodash.get(id)?.join() !== keptLodash.join();
      this.keptLodash.set(id, keptLodash);
    }

    if (!usesCompatObject) {
      this.compatObjects.delete(id);
    } else {
      this.hasNews ||= !this.compatObjects.has(id);
      this.compatObjects.add(id);
    }
  }

  /**
   * Creates the messages to show when a build ends.
   *
   * Warnings are only returned if something was added since the last call, so rebuilds do not repeat them.
   *
   * @param onUnsupported - What to do with code that still needs Lodash.
   * @returns The messages by severity.
   */
  flush(onUnsupported: 'warn' | 'error' | 'ignore'): { errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (onUnsupported === 'ignore') {
      return { errors, warnings };
    }

    if (this.keptLodash.size > 0) {
      if (onUnsupported === 'error') {
        errors.push(describeKeptLodash(this.keptLodash));
      } else if (this.hasNews) {
        warnings.push(describeKeptLodash(this.keptLodash));
      }
    }

    if (this.compatObjects.size > 0 && this.hasNews) {
      warnings.push(describeCompatObject(this.compatObjects));
    }

    this.hasNews = false;

    return { errors, warnings };
  }
}
