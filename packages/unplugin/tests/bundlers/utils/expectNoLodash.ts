import { expect } from 'vitest';
import fs from 'node:fs';
import { COMPAT_OBJECT_MARK, LODASH_MARK } from '../../constants/marks.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';

export function expectNoLodash({ file, warnings }: BuildOutput) {
  const code = fs.readFileSync(file, 'utf8');

  expect(code).not.toContain(LODASH_MARK);
  expect(code).not.toContain(COMPAT_OBJECT_MARK);
  expect(warnings.filter(warning => warning.includes('@es-toolkit/unplugin'))).toEqual([]);
}
