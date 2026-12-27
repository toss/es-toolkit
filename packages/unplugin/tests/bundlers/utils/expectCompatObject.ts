import { expect } from 'vitest';
import fs from 'node:fs';
import { COMPAT_OBJECT_MARK, LODASH_MARK } from '../../constants/marks.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';

export function expectCompatObject({ file, warnings }: BuildOutput) {
  const code = fs.readFileSync(file, 'utf8');

  expect(code).not.toContain(LODASH_MARK);
  expect(code).toContain(COMPAT_OBJECT_MARK);
  expect(warnings.join('\n')).toContain('All of es-toolkit/compat is bundled');
  expect(warnings.join('\n')).toContain('src/value.js');
  expect(warnings.join('\n')).toContain('src/value.cjs');
}
