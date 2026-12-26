import _ from 'lodash';
import * as namespace from 'lodash';
import required from './value.cjs';

const call = (library, name, ...args) => library[name](...args);

console.log(
  JSON.stringify([
    call(_, 'map', [{ a: 1 }], 'a'),
    _.isEqual(1, 1),
    call(namespace, 'chunk', [1, 2], 1),
    _.partial((a, b) => [a, b], _, 2)(1),
    required(),
  ])
);
