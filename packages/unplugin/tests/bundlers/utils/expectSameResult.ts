import { expect } from 'vitest';
import fs from 'node:fs';
import { runBundle } from './runBundle.ts';
import { LODASH_MARK } from '../../constants/marks.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';

export function expectSameResult(original: BuildOutput, replaced: BuildOutput) {
  // The comparison means nothing if the original bundle does not run Lodash.
  expect(fs.readFileSync(original.file, 'utf8')).toContain(LODASH_MARK);
  expect(runBundle(replaced.file)).toEqual(runBundle(original.file));
}
