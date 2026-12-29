import * as toolkit from 'es-toolkit';
import { assert, chunk, sum } from 'es-toolkit';
import { isEqual } from 'es-toolkit/compat';
import { range } from 'es-toolkit/math';

export function esToolkit() {
  assert(isEqual([1], [1]), 'not equal');

  return [chunk([1, 2, 3], 2), sum([1, 2]), range(3), toolkit.camelCase('foo bar'), 'marker:es-toolkit'];
}
