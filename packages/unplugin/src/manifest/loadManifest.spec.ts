import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { loadManifest } from './loadManifest.ts';

const require = createRequire(import.meta.url);

describe('loadManifest', () => {
  it('should not have entry points without subpaths', () => {
    const { entries } = loadManifest();

    expect(entries.has('es-toolkit/fp')).toBe(false);
    expect(entries.has('es-toolkit/types')).toBe(false);
  });

  it('should have every Lodash function that es-toolkit/compat supports', () => {
    const lodash = require('lodash');
    const compat = loadManifest().entries.get('es-toolkit/compat')!;

    const missing = Object.keys(lodash).filter(name => name !== '_' && !compat.has(name));

    expect(missing.sort()).toEqual([
      'VERSION',
      'chain',
      'mixin',
      'noConflict',
      'runInContext',
      'sortedUniq',
      'sortedUniqBy',
      'tap',
      'thru',
    ]);
  });
});
