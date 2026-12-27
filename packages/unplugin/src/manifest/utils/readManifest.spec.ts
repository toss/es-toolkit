import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { Fixture } from '@fixture-kit/core';
import { getPackageDirectory } from './getPackageDirectory.ts';
import { readManifest } from './readManifest.ts';

const require = createRequire(import.meta.url);

describe('readManifest', () => {
  it('should throw when the files are not laid out as expected', async () => {
    await using fixture = await Fixture.create({
      'package.json': JSON.stringify({ exports: {} }),
      dist: {
        'index.mjs': `export * from './chunk-abc.mjs';`,
        compat: { 'index.mjs': '' },
      },
    });

    expect(() => readManifest(fixture.root)).toThrow('Could not find the functions of es-toolkit in');
  });

  it('should have every function of every published entry point, with the same value', () => {
    const { entries } = readManifest(getPackageDirectory());
    const names: string[] = [];
    const different: string[] = [];

    for (const [entry, subpaths] of entries) {
      const barrel = require(entry);

      for (const name of Object.keys(barrel)) {
        if (name === 'default') {
          continue;
        }

        const subpath = subpaths.get(name);
        expect(subpath, `${entry} ${name}`).toBeDefined();

        const { imported } = subpath!;
        const module = require(subpath!.path);
        // The CommonJS subpaths of es-toolkit/compat are the function itself.
        const value = imported === 'default' ? module : module[imported];

        expect(typeof value, `${entry} ${name}`).toBe(typeof barrel[name]);
        names.push(name);
        if (value !== barrel[name]) {
          different.push(`${entry} ${name}`);
        }
      }
    }

    expect(names.length).toBeGreaterThan(500);
    // es-toolkit 1.54.0 publishes these subpaths of es-toolkit/compat from the main library, not from compat.
    // All of them return the same results except `capitalize`: the subpath throws for `null`, `undefined`, and numbers,
    // while `es-toolkit/compat` and Lodash convert them to strings. This has to be fixed in es-toolkit.
    expect(different.sort()).toEqual([
      'es-toolkit/compat capitalize',
      'es-toolkit/compat identity',
      'es-toolkit/compat invert',
      'es-toolkit/compat isFunction',
      'es-toolkit/compat isLength',
      'es-toolkit/compat isNull',
      'es-toolkit/compat isUndefined',
      'es-toolkit/compat noop',
      'es-toolkit/compat once',
      'es-toolkit/compat unary',
    ]);
  });
});
