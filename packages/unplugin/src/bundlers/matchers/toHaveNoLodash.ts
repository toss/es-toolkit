import fs from 'node:fs';
import { COMPAT_OBJECT_MARK, LODASH_MARK } from '../../constants/marks.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';

export function toHaveNoLodash({ file, warnings }: BuildOutput) {
  const code = fs.readFileSync(file, 'utf8');
  const pluginWarnings = warnings.filter(warning => warning.includes('@es-toolkit/unplugin'));

  if (code.includes(LODASH_MARK)) {
    return { pass: false, message: () => `expected ${file} not to contain Lodash` };
  }

  if (code.includes(COMPAT_OBJECT_MARK)) {
    return { pass: false, message: () => `expected ${file} not to contain the default object of es-toolkit/compat` };
  }

  if (pluginWarnings.length > 0) {
    return { pass: false, message: () => `expected no warnings, but got:\n${pluginWarnings.join('\n')}` };
  }

  return { pass: true, message: () => `expected ${file} to contain Lodash` };
}
