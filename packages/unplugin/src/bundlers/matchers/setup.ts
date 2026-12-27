import { expect } from 'vitest';
import { toHaveCompatObject } from './toHaveCompatObject.ts';
import { toHaveKeptLodash } from './toHaveKeptLodash.ts';
import { toHaveNoLodash } from './toHaveNoLodash.ts';
import { toHaveNoReload } from './toHaveNoReload.ts';
import { toHaveOriginalLodash } from './toHaveOriginalLodash.ts';
import { toHaveSameResultAs } from './toHaveSameResultAs.ts';
import { toHaveSourceMap } from './toHaveSourceMap.ts';
import type { BuildOutput } from '../builders/types/BuildOutput.ts';

expect.extend({
  toHaveCompatObject,
  toHaveKeptLodash,
  toHaveNoLodash,
  toHaveNoReload,
  toHaveOriginalLodash,
  toHaveSameResultAs,
  toHaveSourceMap,
});

declare module 'vitest' {
  interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown> {
    toHaveCompatObject: () => R;
    toHaveKeptLodash: () => R;
    toHaveNoLodash: () => R;
    toHaveNoReload: () => R;
    toHaveOriginalLodash: () => R;
    toHaveSameResultAs: (original: BuildOutput) => R;
    toHaveSourceMap: () => R;
  }
}
