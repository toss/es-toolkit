import _ from 'lodash';
import { sortedUniq, uniq } from 'lodash';

console.log(
  JSON.stringify([
    _.chain([1, 2])
      .map(x => x * 2)
      .value(),
    sortedUniq([1, 1, 2]),
    uniq([3, 3]),
  ])
);
