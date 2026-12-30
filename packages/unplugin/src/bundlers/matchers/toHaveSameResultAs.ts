import fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { LODASH_MARK } from '../../constants/marks.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';
import { runBundle } from '../utils/runBundle.ts';

export function toHaveSameResultAs(replaced: BuildOutput, original: BuildOutput) {
  // The comparison means nothing if the original bundle does not run Lodash.
  if (!fs.readFileSync(original.file, 'utf8').includes(LODASH_MARK)) {
    return { pass: false, message: () => `expected ${original.file} to contain Lodash` };
  }

  const actual = runBundle(replaced.file);
  const expected = runBundle(original.file);

  return {
    pass: isDeepStrictEqual(actual, expected),
    message: () => `expected ${replaced.file} to print the same result as ${original.file}`,
    actual,
    expected,
  };
}
