import fs from 'node:fs';
import { LODASH_MARK } from '../../constants/marks.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';

export function toHaveKeptLodash({ file, warnings }: BuildOutput) {
  const messages = warnings.filter(warning => warning.includes('Lodash stays in the bundle'));

  if (!fs.readFileSync(file, 'utf8').includes(LODASH_MARK)) {
    return { pass: false, message: () => `expected ${file} to contain Lodash` };
  }

  if (messages.length !== 1 || !messages[0].includes('src/kept.js: _.chain, sortedUniq')) {
    return {
      pass: false,
      message: () => `expected one warning with 'src/kept.js: _.chain, sortedUniq', but got:\n${messages.join('\n')}`,
    };
  }

  return { pass: true, message: () => `expected ${file} not to keep Lodash` };
}
