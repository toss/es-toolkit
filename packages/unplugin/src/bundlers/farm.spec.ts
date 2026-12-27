import { describe, expect, it } from 'vitest';
import { buildWithFarm } from './builders/buildWithFarm.ts';
import { traceText } from './utils/traceText.ts';
import { createFixture } from '../utils/createFixture.ts';

describe('farm', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'farm-main');

    const original = await buildWithFarm({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithFarm({ root, entry: 'src/main.js', options: {} });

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
    const root = createFixture('app', 'farm-value');

    const original = await buildWithFarm({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithFarm({ root, entry: 'src/value.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveCompatObject();
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'farm-kept');

    const original = await buildWithFarm({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithFarm({ root, entry: 'src/kept.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveKeptLodash();
  });

  it('should fail the build with `onUnsupported: "error"` when Lodash stays', async () => {
    const root = createFixture('app', 'farm-error');

    const build = buildWithFarm({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } });

    await expect(build).rejects.toThrow();
  });

  it('should not fail the build with `onUnsupported: "error"` when all of Lodash is replaced', async () => {
    const root = createFixture('app', 'farm-no-error');

    const build = buildWithFarm({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });

    await expect(build).resolves.toBeDefined();
  });
});
