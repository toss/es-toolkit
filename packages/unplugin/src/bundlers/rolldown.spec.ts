import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildWithRolldown } from './builders/buildWithRolldown.ts';
import { LODASH_MARK } from '../constants/marks.ts';
import { createFixture } from '../utils/createFixture.ts';

describe('rolldown', () => {
  it('should replace Lodash and rewrite es-toolkit imports without changing the result, and map the code to its source', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithRolldown({ root: fixture.root, entry: 'src/main.js', options: false });
    const replaced = await buildWithRolldown({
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

    const original = await buildWithRolldown({ root: fixture.root, entry: 'src/value.js', options: false });
    const replaced = await buildWithRolldown({ root: fixture.root, entry: 'src/value.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveCompatObject();
  });

  it('should keep Lodash for unsupported functions, and report them', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithRolldown({ root: fixture.root, entry: 'src/kept.js', options: false });
    const replaced = await buildWithRolldown({ root: fixture.root, entry: 'src/kept.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(replaced).toHaveKeptLodash();
  });

  it('should fail the build with `checks.unsupportedLodash: "error"` when Lodash stays', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithRolldown({
      root: fixture.root,
      entry: 'src/kept.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    await expect(build).rejects.toThrow();
  });

  it('should not fail the build with `checks.unsupportedLodash: "error"` when all of Lodash is replaced', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithRolldown({
      root: fixture.root,
      entry: 'src/main.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    await expect(build).resolves.toBeDefined();
  });

  it('should leave Lodash in excluded files', async () => {
    await using fixture = await createFixture('app');

    const { file, warnings } = await buildWithRolldown({
      root: fixture.root,
      entry: 'src/main.js',
      options: { transform: { replaceLodash: { exclude: { files: [/fake-cjs-dep/] } } } },
    });

    expect(fs.readFileSync(file, 'utf8')).toContain(LODASH_MARK);
    expect(warnings.join('\n')).not.toContain('@es-toolkit/unplugin');
  });

  it('should leave Lodash in a dependency that has its own version of es-toolkit, and report it', async () => {
    await using fixture = await createFixture('app');
    const dependency = path.join(fixture.root, 'node_modules/fake-nested-dep');

    fs.writeFileSync(
      path.join(dependency, 'sortPoints.js'),
      `import { sortBy } from 'lodash';\nexport const sortPoints = points => sortBy(points);`
    );
    fs.mkdirSync(path.join(dependency, 'node_modules/es-toolkit'), { recursive: true });
    fs.writeFileSync(
      path.join(dependency, 'node_modules/es-toolkit/package.json'),
      JSON.stringify({ name: 'es-toolkit', version: '1.30.0', main: 'index.js' })
    );
    fs.writeFileSync(path.join(dependency, 'node_modules/es-toolkit/index.js'), '');

    const original = await buildWithRolldown({ root: fixture.root, entry: 'src/nested-dep.js', options: false });
    const replaced = await buildWithRolldown({ root: fixture.root, entry: 'src/nested-dep.js', options: {} });

    expect(replaced).toHaveSameResultAs(original);
    expect(fs.readFileSync(replaced.file, 'utf8')).toContain(LODASH_MARK);
    expect(replaced.warnings.join('\n')).toContain(
      'node_modules/fake-nested-dep/sortPoints.js: (the package has its own version of es-toolkit)'
    );
  });

  it('should leave excluded functions in Lodash without a report', async () => {
    await using fixture = await createFixture('app');

    const { file } = await buildWithRolldown({
      root: fixture.root,
      entry: 'src/main.js',
      options: {
        transform: { replaceLodash: { exclude: { functionNames: ['merge'] } } },
        checks: { unsupportedLodash: 'error' },
      },
    });

    expect(fs.readFileSync(file, 'utf8')).toContain(LODASH_MARK);
  });

  it('should leave Lodash alone with `transform.replaceLodash: false`', async () => {
    await using fixture = await createFixture('app');

    const original = await buildWithRolldown({ root: fixture.root, entry: 'src/kept.js', options: false });
    const output = await buildWithRolldown({
      root: fixture.root,
      entry: 'src/kept.js',
      options: { transform: { replaceLodash: false } },
    });

    expect(fs.readFileSync(output.file, 'utf8')).toBe(fs.readFileSync(original.file, 'utf8'));
    expect(output.warnings).toEqual([]);
  });
});
