import fs from 'node:fs';
import { COMPAT_OBJECT_MARK, LODASH_MARK } from '../../constants/marks.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';

export function toHaveCompatObject({ file, warnings }: BuildOutput) {
  const code = fs.readFileSync(file, 'utf8');
  const log = warnings.join('\n');

  if (code.includes(LODASH_MARK)) {
    return { pass: false, message: () => `expected ${file} not to contain Lodash` };
  }

  if (!code.includes(COMPAT_OBJECT_MARK)) {
    return { pass: false, message: () => `expected ${file} to contain the default object of es-toolkit/compat` };
  }

  for (const text of ['All of es-toolkit/compat is bundled', 'src/value.js', 'src/value.cjs']) {
    if (!log.includes(text)) {
      return { pass: false, message: () => `expected a warning with '${text}', but got:\n${log}` };
    }
  }

  return { pass: true, message: () => `expected ${file} not to contain the default object of es-toolkit/compat` };
}
