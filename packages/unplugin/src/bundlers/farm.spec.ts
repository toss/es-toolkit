import { describe, expect, it } from 'vitest';
import { buildWithFarm } from './builders/buildWithFarm.ts';
import { traceText } from './utils/traceText.ts';
import { createFixture } from '../utils/createFixture.ts';

describe('farm', () => {
  it('should replace Lodash and rewrite es-toolkit imports without changing the result, and map the code to its source', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithFarm({ root: fixture.root, entry: 'src/main.js', options: false });
    const replaced = await buildWithFarm({
      root: fixture.root,
      entry: 'src/main.js',
      options: { subpathImports: true },
    });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveNoLodash();
    // Farm maps some columns to a token nearby even without the plugin, so compare with the original bundle.
    expect(traceText(replaced.file, `'marker:default-import'`)).toEqual(
      traceText(original.file, `'marker:default-import'`)
    );
    expect(traceText(replaced.file, `'marker:named-imports'`)).toEqual(
      traceText(original.file, `'marker:named-imports'`)
    );
    expect(traceText(replaced.file, `'marker:es-toolkit'`)).toEqual(traceText(original.file, `'marker:es-toolkit'`));
    expect(traceText(replaced.file, `'marker:require'`)).toEqual(traceText(original.file, `'marker:require'`));
    expect(traceText(replaced.file, `'marker:cjs-dep'`)).toEqual(traceText(original.file, `'marker:cjs-dep'`));
    expect(traceText(replaced.file, `'marker:esm-dep'`)).toEqual(traceText(original.file, `'marker:esm-dep'`));
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithFarm({ root: fixture.root, entry: 'src/value.js', options: false });
    const replaced = await buildWithFarm({ root: fixture.root, entry: 'src/value.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveCompatObject();
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithFarm({ root: fixture.root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithFarm({ root: fixture.root, entry: 'src/kept.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveKeptLodash();
  });

  it('should fail the build with `onUnsupported: "error"` when Lodash stays', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithFarm({ root: fixture.root, entry: 'src/kept.js', options: { onUnsupported: 'error' } });

    // Farm prints errors to stdout.
    await expect(build).rejects.toMatchObject({
      status: 1,
      stdout: expect.stringContaining('src/kept.js: _.chain, sortedUniq'),
    });
  });

  it('should not fail the build with `onUnsupported: "error"` when all of Lodash is replaced', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithFarm({ root: fixture.root, entry: 'src/main.js', options: { onUnsupported: 'error' } });

    await expect(build).resolves.toBeDefined();
  });
});
