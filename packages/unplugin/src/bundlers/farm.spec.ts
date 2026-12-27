import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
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
      options: { transform: { modularizeImports: true } },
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

  it('should fail the build with `checks.unsupportedLodash: "error"` when Lodash stays', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithFarm({
      root: fixture.root,
      entry: 'src/kept.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    // Farm prints errors to stdout.
    await expect(build).rejects.toMatchObject({
      status: 1,
      stdout: expect.stringContaining('src/kept.js: _.chain, sortedUniq'),
    });
  });

  it('should not fail the build with `checks.unsupportedLodash: "error"` when all of Lodash is replaced', async () => {
    await using fixture = await createFixture('app');

    const build = buildWithFarm({
      root: fixture.root,
      entry: 'src/main.js',
      options: { checks: { unsupportedLodash: 'error' } },
    });

    await expect(build).resolves.toBeDefined();
  });

  it('should report Lodash again when it reads the module from the persistent cache', async () => {
    await using fixture = await createFixture('app');
    const input = { root: fixture.root, entry: 'src/nested-dep.js', options: {}, persistentCache: true };

    const first = await buildWithFarm(input);
    const second = await buildWithFarm(input);

    expect(first.warnings.join('\n')).toContain('node_modules/fake-nested-dep/sortPoints.js: _.chain');
    expect(second.warnings).toEqual(first.warnings);
  });

  it('should fail the build with `checks.unsupportedLodash: "error"` after a build that only warned', async () => {
    await using fixture = await createFixture('app');
    const input = { root: fixture.root, entry: 'src/nested-dep.js', persistentCache: true };

    await buildWithFarm({ ...input, options: {} });
    const build = buildWithFarm({ ...input, options: { checks: { unsupportedLodash: 'error' } } });

    await expect(build).rejects.toMatchObject({
      status: 1,
      stdout: expect.stringContaining('node_modules/fake-nested-dep/sortPoints.js: _.chain'),
    });
  });

  it('should not report a cached module that the project no longer imports', async () => {
    await using fixture = await createFixture('app');
    const input = { root: fixture.root, entry: 'src/nested-dep.js', options: {}, persistentCache: true };

    await buildWithFarm(input);
    fs.writeFileSync(path.join(fixture.root, 'src/nested-dep.js'), 'console.log(1);');
    const { warnings } = await buildWithFarm(input);

    expect(warnings).toEqual([]);
  });

  it('should report a cached module again when the project imports it again', async () => {
    await using fixture = await createFixture('app');
    const input = { root: fixture.root, entry: 'src/nested-dep.js', options: {}, persistentCache: true };
    const file = path.join(fixture.root, 'src/nested-dep.js');
    const code = fs.readFileSync(file, 'utf8');

    const first = await buildWithFarm(input);
    fs.writeFileSync(file, 'console.log(1);');
    await buildWithFarm(input);
    fs.writeFileSync(file, code);
    const last = await buildWithFarm(input);

    expect(last.warnings).toEqual(first.warnings);
    expect(last.warnings).toHaveLength(1);
  });

  it('should not report a module that no longer uses Lodash', async () => {
    await using fixture = await createFixture('app');
    const input = { root: fixture.root, entry: 'src/kept.js', options: {}, persistentCache: true };

    const first = await buildWithFarm(input);
    fs.writeFileSync(path.join(fixture.root, 'src/kept.js'), 'console.log(1);');
    const second = await buildWithFarm(input);

    expect(first.warnings).toHaveLength(1);
    expect(second.warnings).toEqual([]);
  });

  it('should report Lodash after the project and its persistent cache move to another directory', async () => {
    await using fixture = await createFixture('app');
    await using movedFixture = await createFixture('app');
    const input = { entry: 'src/nested-dep.js', options: {}, persistentCache: true };
    const cache = 'node_modules/.farm';

    const first = await buildWithFarm({ ...input, root: fixture.root });
    fs.cpSync(path.join(fixture.root, cache), path.join(movedFixture.root, cache), { recursive: true });
    const second = await buildWithFarm({ ...input, root: movedFixture.root });

    expect(first.warnings).toHaveLength(1);
    expect(second.warnings).toEqual(first.warnings);
  });

  it('should not use the persistent cache of other options', async () => {
    await using fixture = await createFixture('app');
    const input = { root: fixture.root, entry: 'src/nested-dep.js', persistentCache: true };

    fs.writeFileSync(
      path.join(fixture.root, 'node_modules/fake-nested-dep/sortPoints.js'),
      `import { sortBy } from 'lodash';\nexport const sortPoints = points => sortBy(points);`
    );

    await buildWithFarm({
      ...input,
      options: { transform: { replaceLodash: { exclude: { functionNames: ['sortBy'] } } } },
    });
    const replaced = await buildWithFarm({ ...input, options: {} });

    expect(replaced).toHaveNoLodash();
  });
});
