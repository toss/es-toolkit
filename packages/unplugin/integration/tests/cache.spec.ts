import { describe, expect, it } from 'vitest';
import path from 'node:path';
import webpack from 'webpack';
import { rspack } from '@rspack/core';
import { loadPlugin } from '../helpers/bundlers.ts';
import { createFixture } from '../helpers/fixture.ts';

interface Compiler {
  run(callback: (error: Error | null, stats?: { toJson(): { errors?: Array<{ message: string }> } }) => void): void;
  close(callback: () => void): void;
}

/** Runs the compiler, waits until the cache is written, and returns the errors. */
async function compile(compiler: Compiler): Promise<string> {
  const stats = await new Promise<{ toJson(): { errors?: Array<{ message: string }> } }>((resolve, reject) => {
    compiler.run((error, stats) => (error != null ? reject(error) : resolve(stats!)));
  });

  await new Promise<void>(resolve => compiler.close(resolve));

  return (stats.toJson().errors ?? []).map(({ message }) => message).join('\n');
}

describe('a persistent cache', () => {
  it('does not hide Lodash from the report in webpack', async () => {
    const root = createFixture('app', 'cache-webpack');
    const plugin = await loadPlugin('webpack');
    const createCompiler = () =>
      webpack({
        context: root,
        mode: 'production',
        entry: './src/kept.js',
        output: { path: path.join(root, 'out') },
        cache: { type: 'filesystem', cacheDirectory: path.join(root, 'cache') },
        plugins: [plugin({ onUnsupported: 'error' })],
      }) as unknown as Compiler;

    expect(await compile(createCompiler())).toContain('src/kept.js: _.chain, sortedUniq');
    expect(await compile(createCompiler())).toContain('src/kept.js: _.chain, sortedUniq');
  });

  it('does not hide Lodash from the report in Rspack', async () => {
    const root = createFixture('app', 'cache-rspack');
    const plugin = await loadPlugin('rspack');
    const createCompiler = () =>
      rspack({
        context: root,
        mode: 'production',
        entry: './src/kept.js',
        output: { path: path.join(root, 'out') },
        cache: { type: 'persistent', storage: { type: 'filesystem', directory: path.join(root, 'cache') } },
        plugins: [plugin({ onUnsupported: 'error' })],
      }) as unknown as Compiler;

    expect(await compile(createCompiler())).toContain('src/kept.js: _.chain, sortedUniq');
    expect(await compile(createCompiler())).toContain('src/kept.js: _.chain, sortedUniq');
  });
});
