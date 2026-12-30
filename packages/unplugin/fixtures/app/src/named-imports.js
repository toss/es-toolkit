import {
  groupBy as group,
  uniq, // The declaration spans several lines, so the code below moves up.
  toPairs,
  entries,
} from 'lodash-es';
import isEqual from 'lodash.isequal';
import get from 'lodash/get.js';

export function namedImports() {
  return [
    group([1.1, 1.2, 2.3], Math.floor),
    uniq([1, 1]),
    toPairs({ a: 1 }),
    entries({ a: 1 }),
    get({ a: { b: 2 } }, 'a.b'),
    isEqual([1], [1]) && 'marker:named-imports',
  ];
}
