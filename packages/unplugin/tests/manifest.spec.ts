import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { loadManifest, readManifest } from '../src/core/manifest.ts';

const require = createRequire(import.meta.url);

describe('the manifest of the installed es-toolkit', () => {
  const { entries } = loadManifest();

  it('does not have entry points without subpaths', () => {
    expect(entries.has('es-toolkit/fp')).toBe(false);
    expect(entries.has('es-toolkit/types')).toBe(false);
  });

  it('has only the Lodash functions that Lodash and es-toolkit/compat both have', () => {
    const lodash = require('lodash') as Record<string, unknown>;
    const compat = entries.get('es-toolkit/compat')!;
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

describe('readManifest', () => {
  it('throws when the files are not laid out as expected', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'es-toolkit-'));

    fs.mkdirSync(path.join(directory, 'dist/compat'), { recursive: true });
    fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ exports: {} }));
    fs.writeFileSync(path.join(directory, 'dist/index.mjs'), `export * from './chunk-abc.mjs';`);
    fs.writeFileSync(path.join(directory, 'dist/compat/index.mjs'), '');

    expect(() => readManifest(directory)).toThrow('Could not find the functions of es-toolkit in');
    fs.rmSync(directory, { recursive: true });
  });
});
