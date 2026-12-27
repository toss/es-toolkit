import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { buildWithRolldown } from './builders/buildWithRolldown.ts';
import { LODASH_MARK } from '../constants/marks.ts';
import { createFixture } from '../utils/createFixture.ts';

describe('rolldown', () => {
  it('should replace Lodash without changing the result, and map the code to its source', async () => {
    const root = createFixture('app', 'rolldown-main');

    const original = await buildWithRolldown({ root, entry: 'src/main.js', options: false });
    const replaced = await buildWithRolldown({ root, entry: 'src/main.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveNoLodash();
    expect(replaced).toHaveSourceMap();
  });

  it('should use the default object of es-toolkit/compat when `_` is a value', async () => {
    const root = createFixture('app', 'rolldown-value');

    const original = await buildWithRolldown({ root, entry: 'src/value.js', options: false });
    const replaced = await buildWithRolldown({ root, entry: 'src/value.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveCompatObject();
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    const root = createFixture('app', 'rolldown-kept');

    const original = await buildWithRolldown({ root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithRolldown({ root, entry: 'src/kept.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveKeptLodash();
  });

  it('should fail the build with `onUnsupported: "error"` when Lodash stays', async () => {
    const root = createFixture('app', 'rolldown-error');

    const build = buildWithRolldown({ root, entry: 'src/kept.js', options: { onUnsupported: 'error' } });

    await expect(build).rejects.toThrow();
  });

  it('should not fail the build with `onUnsupported: "error"` when all of Lodash is replaced', async () => {
    const root = createFixture('app', 'rolldown-no-error');

    const build = buildWithRolldown({ root, entry: 'src/main.js', options: { onUnsupported: 'error' } });

    await expect(build).resolves.toBeDefined();
  });

  it('should leave Lodash in excluded files', async () => {
    const root = createFixture('app', 'options-exclude');

    const { file, warnings } = await buildWithRolldown({
      root,
      entry: 'src/main.js',
      options: { exclude: { files: [/fake-cjs-dep/] } },
    });

    expect(fs.readFileSync(file, 'utf8')).toContain(LODASH_MARK);
    expect(warnings.join('\n')).not.toContain('@es-toolkit/unplugin');
  });

  it('should leave excluded functions in Lodash without a report', async () => {
    const root = createFixture('app', 'options-exclude-functions');

    const { file } = await buildWithRolldown({
      root,
      entry: 'src/main.js',
      options: { exclude: { functionNames: ['merge'] }, onUnsupported: 'error' },
    });

    expect(fs.readFileSync(file, 'utf8')).toContain(LODASH_MARK);
  });
});
