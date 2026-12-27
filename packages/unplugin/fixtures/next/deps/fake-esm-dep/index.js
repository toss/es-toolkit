import { chunk } from 'es-toolkit';
import { merge } from 'lodash-es';
import * as L from 'lodash-es';

export const esmDep = () => [merge({ a: 1 }, { b: 2 }), L.zip([1], [2]), chunk([1, 2], 1), 'marker:esm-dep'];
