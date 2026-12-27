import { chunk, debounce, sum } from 'es-toolkit';
import { isEqual } from 'es-toolkit/compat';
import cjsDep from 'fake-cjs-dep';
import _ from 'lodash';
import get from 'lodash/get';
import { typed } from './typed.ts';

console.log(_.map([1], String), get({ a: 1 }, 'a'), cjsDep(), chunk([1], 1), debounce, sum([1]), isEqual(1, 1), typed);
