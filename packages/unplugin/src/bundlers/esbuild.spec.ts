import { describe, expect, it } from 'vitest';
import { build } from 'esbuild';
import fs from 'node:fs';
import { buildWithEsbuild } from './builders/buildWithEsbuild.ts';
import { loadPlugin } from './utils/loadPlugin.ts';
import { LODASH_MARK } from '../constants/marks.ts';
import { createFixture } from '../utils/createFixture.ts';

describe('esbuild', () => {
  it('should replace Lodash and rewrite es-toolkit imports without changing the result, and map the code to its source', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithEsbuild({ root: fixture.root, entry: 'src/main.js', options: false });
    const replaced = await buildWithEsbuild({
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

    const original = await buildWithEsbuild({ root: fixture.root, entry: 'src/value.js', options: false });
    const replaced = await buildWithEsbuild({ root: fixture.root, entry: 'src/value.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveCompatObject();
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithEsbuild({ root: fixture.root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithEsbuild({ root: fixture.root, entry: 'src/kept.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveKeptLodash();
  });

  it('should fail the build with `checks.unsupportedLodash: "error"` when Lodash stays', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithEsbuild({
      root: fixture.root,
      entry: 'src/kept.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    await expect(build).rejects.toThrow();
  });

  it('should not fail the build with `checks.unsupportedLodash: "error"` when all of Lodash is replaced', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithEsbuild({
      root: fixture.root,
      entry: 'src/main.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    await expect(build).resolves.toBeDefined();
  });

  it('should not report anything with `ignore`', async () => {
    await using fixture = await createFixture('app');

    const { warnings } = await buildWithEsbuild({
      root: fixture.root,
      entry: 'src/kept.js',
      options: { checks: { unsupportedLodash: 'ignore' } },
    });

    expect(warnings).toEqual([]);
  });

  it('should keep the loaders of esbuild, such as JSX in `.js` files', async () => {
    await using fixture = await createFixture('app');
    const esToolkit = await loadPlugin('esbuild');

    fs.writeFileSync(`${fixture.root}/src/jsx.js`, `import _ from 'lodash';\nexport default <a>{_.map([])}</a>;`);

    const { outputFiles } = await build({
      entryPoints: [`${fixture.root}/src/jsx.js`],
      bundle: true,
      write: false,
      format: 'esm',
      external: ['react'],
      loader: { '.js': 'jsx' },
      plugins: [esToolkit()],
    });

    expect(outputFiles[0].text).toContain('React.createElement');
    expect(outputFiles[0].text).not.toContain(LODASH_MARK);
  });
});
