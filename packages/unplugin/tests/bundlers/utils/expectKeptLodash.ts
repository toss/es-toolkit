import { expect } from 'vitest';
import fs from 'node:fs';
import { LODASH_MARK } from '../../constants/marks.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';

export function expectKeptLodash({ file, warnings }: BuildOutput) {
  const messages = warnings.filter(warning => warning.includes('Lodash stays in the bundle'));

  expect(fs.readFileSync(file, 'utf8')).toContain(LODASH_MARK);
  expect(messages).toHaveLength(1);
  expect(messages[0]).toContain('src/kept.js: _.chain, sortedUniq');
}
