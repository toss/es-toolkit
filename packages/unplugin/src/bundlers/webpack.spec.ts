import { describe, expect, it } from 'vitest';
import path from 'node:path';
import webpack from 'webpack';
import { buildWithWebpack } from './builders/buildWithWebpack.ts';
import { runCompiler } from './builders/utils/runCompiler.ts';
import { loadPlugin } from './utils/loadPlugin.ts';
import { createFixture } from '../utils/createFixture.ts';

describe('webpack', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'webpack-main');

    const original = await buildWithWebpack({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithWebpack({ root, entry: 'src/main.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveNoLodash();
    expect(replaced).toHaveSourceMap();
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'webpack-value');

    const original = await buildWithWebpack({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithWebpack({ root, entry: 'src/value.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveCompatObject();
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'webpack-kept');

    const original = await buildWithWebpack({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithWebpack({ root, entry: 'src/kept.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveKeptLodash();
  });

  it('should fail the build with `onUnsupported: "error"` when Lodash stays', async () => {
    const root = createFixture('app', 'webpack-error');

    const build = buildWithWebpack({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } });

    await expect(build).rejects.toThrow();
  });

  it('should not fail the build with `onUnsupported: "error"` when all of Lodash is replaced', async () => {
    const root = createFixture('app', 'webpack-no-error');

    const build = buildWithWebpack({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });

    await expect(build).resolves.toBeDefined();
  });

  it('should not hide Lodash from the report when it uses a persistent cache', async () => {
    const root = createFixture('app', 'cache-webpack');
    const esToolkit = await loadPlugin('webpack');
    const options: webpack.Configuration = {
      context: root,
      mode: 'production',
      entry: './src/kept.js',
      output: { path: path.join(root, 'out') },
      cache: { type: 'filesystem', cacheDirectory: path.join(root, 'cache') },
    };

    const first = await runCompiler(webpack({ ...options, plugins: [esToolkit({ onUnsupported: 'error' })] })!);
    const second = await runCompiler(webpack({ ...options, plugins: [esToolkit({ onUnsupported: 'error' })] })!);

    expect(first.errors.join('\n')).toContain('src/kept.js: _.chain, sortedUniq');
    expect(second.errors.join('\n')).toContain('src/kept.js: _.chain, sortedUniq');
  });
});
