import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import {
  buildWithBun,
  buildWithEsbuild,
  buildWithFarm,
  buildWithRolldown,
  buildWithRollup,
  buildWithRsbuild,
  buildWithRspack,
  buildWithVite,
  buildWithWebpack,
  type BuildInput,
  type BuildOutput,
} from '../helpers/bundlers.ts';
import { COMPAT_OBJECT_MARK, createFixture, LODASH_MARK, run } from '../helpers/fixture.ts';
import { traceText } from '../helpers/source-map.ts';

type Build = (input: BuildInput) => Promise<BuildOutput>;

/** Builds an entry of the fixture with and without the plugin, and checks that both print the same. */
async function buildBoth(build: Build, name: string, entry: string) {
  const root = createFixture('app', name);
  const original = await build({ root, entry, options: false });
  const replaced = await build({ root, entry, options: {} });
  const code = fs.readFileSync(replaced.file, 'utf8');

  // The comparison means nothing if the original bundle does not run Lodash.
  expect(fs.readFileSync(original.file, 'utf8')).toContain(LODASH_MARK);
  expect(run(replaced.file)).toEqual(run(original.file));

  return { ...replaced, root, code };
}

async function checkReplacement(build: Build, name: string): Promise<void> {
  const { file, code, warnings } = await buildBoth(build, `${name}-main`, 'src/main.js');

  expect(code).not.toContain(LODASH_MARK);
  expect(code).not.toContain(COMPAT_OBJECT_MARK);
  expect(warnings.filter(warning => warning.includes('@es-toolkit/unplugin'))).toEqual([]);

  expectOrigin(file, 'marker:default-import', 'default-import.js');
  expectOrigin(file, 'marker:named-imports', 'named-imports.js');
  expectOrigin(file, 'marker:es-toolkit', 'es-toolkit.js');
  expectOrigin(file, 'marker:require', 'require.cjs');
  expectOrigin(file, 'marker:cjs-dep', 'index.js');
  expectOrigin(file, 'marker:esm-dep', 'index.js');
}

/** Checks that the source map leads to the line and the column of the marker in the original file. */
function expectOrigin(file: string, marker: string, source: string): void {
  const quote = fs.readFileSync(file, 'utf8').includes(`"${marker}"`) ? '"' : "'";
  const origin = traceText(file, `${quote}${marker}${quote}`);

  expect(origin.source).toBe(source);
  expect(origin.code.startsWith(`'${marker}'`), `${marker}: ${origin.code}`).toBe(true);
}

async function checkCompatObject(build: Build, name: string): Promise<void> {
  const { code, warnings } = await buildBoth(build, `${name}-value`, 'src/value.js');

  expect(code).not.toContain(LODASH_MARK);
  expect(code).toContain(COMPAT_OBJECT_MARK);
  expect(warnings.join('\n')).toContain('All of es-toolkit/compat is bundled');
  expect(warnings.join('\n')).toContain('src/value.js');
  expect(warnings.join('\n')).toContain('src/value.cjs');
}

async function checkKeptLodash(build: Build, name: string): Promise<void> {
  const { root, code, warnings } = await buildBoth(build, `${name}-kept`, 'src/kept.js');
  const messages = warnings.filter(warning => warning.includes('Lodash stays in the bundle'));

  expect(code).toContain(LODASH_MARK);
  expect(messages).toHaveLength(1);
  expect(messages[0]).toContain('src/kept.js: _.chain, sortedUniq');

  await expect(build({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } })).rejects.toThrow();
  await build({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });
}

describe('esbuild', () => {
  it('replaces Lodash without changing the result, and maps the code to its source', async () => {
    await checkReplacement(buildWithEsbuild, 'esbuild');
  });

  it('uses the default object of es-toolkit/compat when `_` is a value', async () => {
    await checkCompatObject(buildWithEsbuild, 'esbuild');
  });

  it('keeps Lodash for unsupported functions, and reports them', async () => {
    await checkKeptLodash(buildWithEsbuild, 'esbuild');
  });
});

describe('Rollup', () => {
  it('replaces Lodash without changing the result, and maps the code to its source', async () => {
    await checkReplacement(buildWithRollup, 'rollup');
  });

  it('uses the default object of es-toolkit/compat when `_` is a value', async () => {
    await checkCompatObject(buildWithRollup, 'rollup');
  });

  it('keeps Lodash for unsupported functions, and reports them', async () => {
    await checkKeptLodash(buildWithRollup, 'rollup');
  });
});

describe('Rolldown', () => {
  it('replaces Lodash without changing the result, and maps the code to its source', async () => {
    await checkReplacement(buildWithRolldown, 'rolldown');
  });

  it('uses the default object of es-toolkit/compat when `_` is a value', async () => {
    await checkCompatObject(buildWithRolldown, 'rolldown');
  });

  it('keeps Lodash for unsupported functions, and reports them', async () => {
    await checkKeptLodash(buildWithRolldown, 'rolldown');
  });
});

describe('Vite', () => {
  it('replaces Lodash without changing the result, and maps the code to its source', async () => {
    await checkReplacement(buildWithVite, 'vite');
  });

  it('uses the default object of es-toolkit/compat when `_` is a value', async () => {
    await checkCompatObject(buildWithVite, 'vite');
  });

  it('keeps Lodash for unsupported functions, and reports them', async () => {
    await checkKeptLodash(buildWithVite, 'vite');
  });
});

describe('webpack', () => {
  it('replaces Lodash without changing the result, and maps the code to its source', async () => {
    await checkReplacement(buildWithWebpack, 'webpack');
  });

  it('uses the default object of es-toolkit/compat when `_` is a value', async () => {
    await checkCompatObject(buildWithWebpack, 'webpack');
  });

  it('keeps Lodash for unsupported functions, and reports them', async () => {
    await checkKeptLodash(buildWithWebpack, 'webpack');
  });
});

describe('Rspack', () => {
  it('replaces Lodash without changing the result, and maps the code to its source', async () => {
    await checkReplacement(buildWithRspack, 'rspack');
  });

  it('uses the default object of es-toolkit/compat when `_` is a value', async () => {
    await checkCompatObject(buildWithRspack, 'rspack');
  });

  it('keeps Lodash for unsupported functions, and reports them', async () => {
    await checkKeptLodash(buildWithRspack, 'rspack');
  });
});

describe('Rsbuild', () => {
  it('replaces Lodash without changing the result, and maps the code to its source', async () => {
    await checkReplacement(buildWithRsbuild, 'rsbuild');
  });

  it('uses the default object of es-toolkit/compat when `_` is a value', async () => {
    await checkCompatObject(buildWithRsbuild, 'rsbuild');
  });

  it('keeps Lodash for unsupported functions, and reports them', async () => {
    await checkKeptLodash(buildWithRsbuild, 'rsbuild');
  });
});

describe('Bun', () => {
  it('replaces Lodash without changing the result, and maps the code to its source', async () => {
    await checkReplacement(buildWithBun, 'bun');
  });

  it('uses the default object of es-toolkit/compat when `_` is a value', async () => {
    await checkCompatObject(buildWithBun, 'bun');
  });

  it('keeps Lodash for unsupported functions, and reports them', async () => {
    await checkKeptLodash(buildWithBun, 'bun');
  });
});

describe('Farm', () => {
  it('replaces Lodash without changing the result, and maps the code to its source', async () => {
    const { root, file, code } = await buildBoth(buildWithFarm, 'farm-main', 'src/main.js');

    expect(code).not.toContain(LODASH_MARK);
    expect(code).not.toContain(COMPAT_OBJECT_MARK);

    // Farm maps some columns to a token nearby even without the plugin, so compare with the original bundle.
    const original = `${root}/out-original/out.mjs`;

    expect(traceText(file, `'marker:default-import'`)).toEqual(traceText(original, `'marker:default-import'`));
    expect(traceText(file, `'marker:named-imports'`)).toEqual(traceText(original, `'marker:named-imports'`));
    expect(traceText(file, `'marker:es-toolkit'`)).toEqual(traceText(original, `'marker:es-toolkit'`));
    expect(traceText(file, `'marker:require'`)).toEqual(traceText(original, `'marker:require'`));
    expect(traceText(file, `'marker:cjs-dep'`)).toEqual(traceText(original, `'marker:cjs-dep'`));
    expect(traceText(file, `'marker:esm-dep'`)).toEqual(traceText(original, `'marker:esm-dep'`));
  });

  it('uses the default object of es-toolkit/compat when `_` is a value', async () => {
    await checkCompatObject(buildWithFarm, 'farm');
  });

  it('keeps Lodash for unsupported functions, and reports them', async () => {
    await checkKeptLodash(buildWithFarm, 'farm');
  });
});
