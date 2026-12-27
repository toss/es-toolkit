import { describe, expect, it } from 'vitest';
import path from 'node:path';
import webpack from 'webpack';
import { rspack } from '@rspack/core';
import { runCompiler } from './builders/utils/runCompiler.ts';
import { createFixture } from '../utils/createFixture.ts';
import { loadPlugin } from '../utils/loadPlugin.ts';

describe('persistent cache', () => {
  it('should not hide Lodash from the report in webpack', async () => {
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

  it('should not hide Lodash from the report in Rspack', async () => {
    const root = createFixture('app', 'cache-rspack');
    const esToolkit = await loadPlugin('rspack');
    const options = {
      context: root,
      mode: 'production' as const,
      entry: './src/kept.js',
      output: { path: path.join(root, 'out') },
      cache: {
        type: 'persistent' as const,
        storage: { type: 'filesystem' as const, directory: path.join(root, 'cache') },
      },
    };

    const first = await runCompiler(rspack({ ...options, plugins: [esToolkit({ onUnsupported: 'error' })] }));
    const second = await runCompiler(rspack({ ...options, plugins: [esToolkit({ onUnsupported: 'error' })] }));

    expect(first.errors.join('\n')).toContain('src/kept.js: _.chain, sortedUniq');
    expect(second.errors.join('\n')).toContain('src/kept.js: _.chain, sortedUniq');
  });
});
