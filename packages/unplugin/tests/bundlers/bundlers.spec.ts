import { describe, expect, it } from 'vitest';
import { buildWithBun } from './builders/buildWithBun.ts';
import { buildWithEsbuild } from './builders/buildWithEsbuild.ts';
import { buildWithFarm } from './builders/buildWithFarm.ts';
import { buildWithRolldown } from './builders/buildWithRolldown.ts';
import { buildWithRollup } from './builders/buildWithRollup.ts';
import { buildWithRsbuild } from './builders/buildWithRsbuild.ts';
import { buildWithRspack } from './builders/buildWithRspack.ts';
import { buildWithVite } from './builders/buildWithVite.ts';
import { buildWithWebpack } from './builders/buildWithWebpack.ts';
import { expectCompatObject } from './utils/expectCompatObject.ts';
import { expectKeptLodash } from './utils/expectKeptLodash.ts';
import { expectNoLodash } from './utils/expectNoLodash.ts';
import { expectSameResult } from './utils/expectSameResult.ts';
import { expectSourceMap } from './utils/expectSourceMap.ts';
import { traceText } from './utils/traceText.ts';
import { createFixture } from '../utils/createFixture.ts';

describe('buildWithEsbuild', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'esbuild-main');

    const original = await buildWithEsbuild({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithEsbuild({ root, entry: 'src/main.js', options: {} });

    expectSameResult(original, replaced);
    expectNoLodash(replaced);
    expectSourceMap(replaced);
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'esbuild-value');

    const original = await buildWithEsbuild({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithEsbuild({ root, entry: 'src/value.js', options: {} });

    expectSameResult(original, replaced);
    expectCompatObject(replaced);
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'esbuild-kept');

    const original = await buildWithEsbuild({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithEsbuild({ root, entry: 'src/kept.js', options: {} });

    expectSameResult(original, replaced);
    expectKeptLodash(replaced);

    await expect(
      buildWithEsbuild({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })
    ).rejects.toThrow();
    await buildWithEsbuild({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});

describe('buildWithRollup', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'rollup-main');

    const original = await buildWithRollup({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithRollup({ root, entry: 'src/main.js', options: {} });

    expectSameResult(original, replaced);
    expectNoLodash(replaced);
    expectSourceMap(replaced);
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'rollup-value');

    const original = await buildWithRollup({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithRollup({ root, entry: 'src/value.js', options: {} });

    expectSameResult(original, replaced);
    expectCompatObject(replaced);
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'rollup-kept');

    const original = await buildWithRollup({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithRollup({ root, entry: 'src/kept.js', options: {} });

    expectSameResult(original, replaced);
    expectKeptLodash(replaced);

    await expect(
      buildWithRollup({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })
    ).rejects.toThrow();
    await buildWithRollup({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});

describe('buildWithRolldown', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'rolldown-main');

    const original = await buildWithRolldown({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithRolldown({ root, entry: 'src/main.js', options: {} });

    expectSameResult(original, replaced);
    expectNoLodash(replaced);
    expectSourceMap(replaced);
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'rolldown-value');

    const original = await buildWithRolldown({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithRolldown({ root, entry: 'src/value.js', options: {} });

    expectSameResult(original, replaced);
    expectCompatObject(replaced);
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'rolldown-kept');

    const original = await buildWithRolldown({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithRolldown({ root, entry: 'src/kept.js', options: {} });

    expectSameResult(original, replaced);
    expectKeptLodash(replaced);

    await expect(
      buildWithRolldown({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })
    ).rejects.toThrow();
    await buildWithRolldown({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});

describe('buildWithVite', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'vite-main');

    const original = await buildWithVite({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithVite({ root, entry: 'src/main.js', options: {} });

    expectSameResult(original, replaced);
    expectNoLodash(replaced);
    expectSourceMap(replaced);
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'vite-value');

    const original = await buildWithVite({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithVite({ root, entry: 'src/value.js', options: {} });

    expectSameResult(original, replaced);
    expectCompatObject(replaced);
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'vite-kept');

    const original = await buildWithVite({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithVite({ root, entry: 'src/kept.js', options: {} });

    expectSameResult(original, replaced);
    expectKeptLodash(replaced);

    await expect(buildWithVite({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })).rejects.toThrow();
    await buildWithVite({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});

describe('buildWithWebpack', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'webpack-main');

    const original = await buildWithWebpack({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithWebpack({ root, entry: 'src/main.js', options: {} });

    expectSameResult(original, replaced);
    expectNoLodash(replaced);
    expectSourceMap(replaced);
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'webpack-value');

    const original = await buildWithWebpack({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithWebpack({ root, entry: 'src/value.js', options: {} });

    expectSameResult(original, replaced);
    expectCompatObject(replaced);
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'webpack-kept');

    const original = await buildWithWebpack({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithWebpack({ root, entry: 'src/kept.js', options: {} });

    expectSameResult(original, replaced);
    expectKeptLodash(replaced);

    await expect(
      buildWithWebpack({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })
    ).rejects.toThrow();
    await buildWithWebpack({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});

describe('buildWithRspack', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'rspack-main');

    const original = await buildWithRspack({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithRspack({ root, entry: 'src/main.js', options: {} });

    expectSameResult(original, replaced);
    expectNoLodash(replaced);
    expectSourceMap(replaced);
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'rspack-value');

    const original = await buildWithRspack({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithRspack({ root, entry: 'src/value.js', options: {} });

    expectSameResult(original, replaced);
    expectCompatObject(replaced);
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'rspack-kept');

    const original = await buildWithRspack({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithRspack({ root, entry: 'src/kept.js', options: {} });

    expectSameResult(original, replaced);
    expectKeptLodash(replaced);

    await expect(
      buildWithRspack({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })
    ).rejects.toThrow();
    await buildWithRspack({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});

describe('buildWithRsbuild', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'rsbuild-main');

    const original = await buildWithRsbuild({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithRsbuild({ root, entry: 'src/main.js', options: {} });

    expectSameResult(original, replaced);
    expectNoLodash(replaced);
    expectSourceMap(replaced);
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'rsbuild-value');

    const original = await buildWithRsbuild({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithRsbuild({ root, entry: 'src/value.js', options: {} });

    expectSameResult(original, replaced);
    expectCompatObject(replaced);
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'rsbuild-kept');

    const original = await buildWithRsbuild({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithRsbuild({ root, entry: 'src/kept.js', options: {} });

    expectSameResult(original, replaced);
    expectKeptLodash(replaced);

    await expect(
      buildWithRsbuild({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })
    ).rejects.toThrow();
    await buildWithRsbuild({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});

describe('buildWithBun', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'bun-main');

    const original = await buildWithBun({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithBun({ root, entry: 'src/main.js', options: {} });

    expectSameResult(original, replaced);
    expectNoLodash(replaced);
    expectSourceMap(replaced);
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'bun-value');

    const original = await buildWithBun({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithBun({ root, entry: 'src/value.js', options: {} });

    expectSameResult(original, replaced);
    expectCompatObject(replaced);
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'bun-kept');

    const original = await buildWithBun({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithBun({ root, entry: 'src/kept.js', options: {} });

    expectSameResult(original, replaced);
    expectKeptLodash(replaced);

    await expect(buildWithBun({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })).rejects.toThrow();
    await buildWithBun({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});

describe('buildWithFarm', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'farm-main');

    const original = await buildWithFarm({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithFarm({ root, entry: 'src/main.js', options: {} });

    expectSameResult(original, replaced);
    expectNoLodash(replaced);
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

    expectSameResult(original, replaced);
    expectCompatObject(replaced);
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'farm-kept');

    const original = await buildWithFarm({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithFarm({ root, entry: 'src/kept.js', options: {} });

    expectSameResult(original, replaced);
    expectKeptLodash(replaced);

    await expect(buildWithFarm({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })).rejects.toThrow();
    await buildWithFarm({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
  });
});
