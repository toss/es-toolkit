import { chunk, type DebouncedFunction, pick } from 'es-toolkit';
import cjsDep from 'fake-cjs-dep';
import { esmDep } from 'fake-esm-dep';
import _ from 'lodash';
import { groupBy as gb } from 'lodash-es';
import get from 'lodash/get';

const list = (...args: number[]) => args;

export function result() {
  const debounced: DebouncedFunction<() => void> | null = null;

  return {
    get: get({ a: { b: 2 } }, 'a.b'),
    groupBy: gb([1.1, 1.2, 2.3], Math.floor),
    placeholder: _.partial(list, _ as never, 2)(1, 3),
    chunk: chunk([1, 2, 3], 2),
    pick: pick({ a: 1, b: 2 }, ['a']),
    cjsDep: cjsDep(),
    esmDep: esmDep(),
    debounced,
  };
}
