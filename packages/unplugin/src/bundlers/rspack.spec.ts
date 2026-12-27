import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { rspack } from '@rspack/core';
import { buildWithRspack } from './builders/buildWithRspack.ts';
import { runCompiler } from './builders/utils/runCompiler.ts';
import { loadPlugin } from './utils/loadPlugin.ts';
import { createFixture } from '../utils/createFixture.ts';

describe('rspack', () => {
  it('should replace Lodash and rewrite es-toolkit imports without changing the result, and map the code to its source', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithRspack({ root: fixture.root, entry: 'src/main.js', options: false });
    const replaced = await buildWithRspack({
      root: fixture.root,
      entry: 'src/main.js',
      options: { transform: { modularizeImports: true } },
    });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveNoLodash();
    expect(replaced).toHaveSourceMap();
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithRspack({ root: fixture.root, entry: 'src/value.js', options: false });
    const replaced = await buildWithRspack({ root: fixture.root, entry: 'src/value.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveCompatObject();
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithRspack({ root: fixture.root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithRspack({ root: fixture.root, entry: 'src/kept.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveKeptLodash();
  });

  it('should fail the build with `checks.unsupportedLodash: "error"` when Lodash stays', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithRspack({
      root: fixture.root,
      entry: 'src/kept.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    await expect(build).rejects.toThrow();
  });

  it('should not fail the build with `checks.unsupportedLodash: "error"` when all of Lodash is replaced', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithRspack({
      root: fixture.root,
      entry: 'src/main.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    await expect(build).resolves.toBeDefined();
  });

  it('should not hide Lodash from the report when it uses a persistent cache', async () => {
    await using fixture = await createFixture('app');
    const esToolkit = await loadPlugin('rspack');
    const options = {
      context: fixture.root,
      mode: 'production' as const,
      entry: './src/kept.js',
      output: { path: path.join(fixture.root, 'out') },
      cache: {
        type: 'persistent' as const,
        storage: { type: 'filesystem' as const, directory: path.join(fixture.root, 'cache') },
      },
    };

    const first = await runCompiler(
      rspack({ ...options, plugins: [esToolkit({ checks: { unsupportedLodash: 'error' } })] })
    );
    const second = await runCompiler(
      rspack({ ...options, plugins: [esToolkit({ checks: { unsupportedLodash: 'error' } })] })
    );

    expect(first.errors.join('\n')).toContain('src/kept.js: _.chain, sortedUniq');
    expect(second.errors.join('\n')).toContain('src/kept.js: _.chain, sortedUniq');
  });
});
