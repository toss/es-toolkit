'use client';

import { chunk } from 'es-toolkit';
import { capitalize, map } from 'lodash';

export default function Client() {
  return <p>{map(chunk(['a', 'b', 'c'], 2), row => capitalize(row.join('')))}</p>;
}
