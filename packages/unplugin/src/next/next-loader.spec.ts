import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import esToolkitLoader from './next-loader.ts';
import { buildNext } from './utils/buildNext.ts';
import { serveNext } from './utils/serveNext.ts';
import { LODASH_MARK } from '../constants/marks.ts';
import { createFixture } from '../utils/createFixture.ts';

const DEFAULT_OPTIONS = { FIXTURE_OPTIONS: '{}' };

describe('esToolkitLoader', () => {
  it('should leave es-toolkit imports alone by default', () => {
    const code = `import { chunk } from 'es-toolkit';`;
    const context = {
      resourcePath: '/app/main.js',
      getOptions: () => ({}),
      callback: vi.fn(),
      emitWarning: vi.fn(),
      emitError: vi.fn(),
    };

    esToolkitLoader.call(context, code);

    expect(context.callback).toHaveBeenCalledWith(null, code, undefined);
  });

  it('should rewrite es-toolkit imports with `transform.modularizeImports: true`', () => {
    const code = `import { chunk } from 'es-toolkit';`;
    const context = {
      resourcePath: '/app/main.js',
      getOptions: () => ({ transform: { modularizeImports: true } }),
      callback: vi.fn(),
      emitWarning: vi.fn(),
      emitError: vi.fn(),
    };

    esToolkitLoader.call(context, code);

    expect(context.callback).toHaveBeenCalledWith(
      null,
      `import { chunk } from 'es-toolkit/array/chunk';`,
      expect.anything()
    );
  });

  it('should leave Lodash alone with `transform.replaceLodash: false`', () => {
    const code = `import { map } from 'lodash';`;
    const context = {
      resourcePath: '/app/main.js',
      getOptions: () => ({ transform: { replaceLodash: false } }),
      callback: vi.fn(),
      emitWarning: vi.fn(),
      emitError: vi.fn(),
    };

    esToolkitLoader.call(context, code);

    expect(context.callback).toHaveBeenCalledWith(null, code, undefined);
  });
});

describe('next build', () => {
  it('should replace Lodash with Turbopack', async () => {
    await using fixture = await createFixture('next');
    const original = await buildNext(fixture.root, '.next-original', []);
    const replaced = await buildNext(fixture.root, '.next', [], {
      FIXTURE_OPTIONS: '{"transform":{"modularizeImports":true},"checks":{"unsupportedLodash":"error"}}',
    });

    expect(original.exitCode, original.output).toBe(0);
    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.exitCode, replaced.output).toBe(0);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.output).not.toContain('@es-toolkit/unplugin');
  });

  it('should replace Lodash with webpack', async () => {
    await using fixture = await createFixture('next');
    const original = await buildNext(fixture.root, '.next-original', ['--webpack']);
    const replaced = await buildNext(fixture.root, '.next', ['--webpack'], {
      FIXTURE_OPTIONS: '{"transform":{"modularizeImports":true},"checks":{"unsupportedLodash":"error"}}',
    });

    expect(original.exitCode, original.output).toBe(0);
    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.exitCode, replaced.output).toBe(0);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.output).not.toContain('@es-toolkit/unplugin');
  });

  it('should pass a RegExp to the loader of Turbopack', async () => {
    await using fixture = await createFixture('next');
    const { exitCode, code } = await buildNext(fixture.root, '.next', [], {
      ...DEFAULT_OPTIONS,
      FIXTURE_EXCLUDE: 'node_modules',
    });

    expect(exitCode).toBe(0);
    expect(code).toContain(LODASH_MARK);
  });

  it('should run next to a rule of the user for the same files', async () => {
    await using fixture = await createFixture('next');
    const { page, code } = await buildNext(fixture.root, '.next', [], { ...DEFAULT_OPTIONS, FIXTURE_USER_RULE: '1' });

    expect(page).toContain('data-user-loader');
    expect(code).not.toContain(LODASH_MARK);
  });

  it('should report code that needs Lodash with Turbopack', async () => {
    await using fixture = await createFixture('next');
    const file = path.join(fixture.root, 'app/page.js');

    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('_.isEqual([1], [1])', '_.chain([1]).value()'));

    const warned = await buildNext(fixture.root, '.next', [], DEFAULT_OPTIONS);
    const failed = await buildNext(fixture.root, '.next', [], {
      FIXTURE_OPTIONS: '{"checks":{"unsupportedLodash":"error"}}',
    });

    expect(warned.exitCode).toBe(0);
    expect(warned.output).toContain('app/page.js: _.chain');
    expect(failed.exitCode).not.toBe(0);
    expect(failed.output).toContain('app/page.js: _.chain');
  });

  it('should report code that needs Lodash with webpack', async () => {
    await using fixture = await createFixture('next');
    const file = path.join(fixture.root, 'app/page.js');

    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('_.isEqual([1], [1])', '_.chain([1]).value()'));

    const warned = await buildNext(fixture.root, '.next', ['--webpack'], DEFAULT_OPTIONS);
    // This build reads the modules from the persistent cache of the previous one.
    const failed = await buildNext(fixture.root, '.next', ['--webpack'], {
      FIXTURE_OPTIONS: '{"checks":{"unsupportedLodash":"error"}}',
    });

    expect(warned.exitCode).toBe(0);
    expect(warned.output).toContain('app/page.js: _.chain');
    expect(failed.exitCode).not.toBe(0);
    expect(failed.output).toContain('app/page.js: _.chain');
  });
});

describe('next dev', () => {
  it('should replace Lodash with Turbopack', async () => {
    await using originalFixture = await createFixture('next');
    await using replacedFixture = await createFixture('next');

    const original = await serveNext(originalFixture.root, []);
    const replaced = await serveNext(replacedFixture.root, [], DEFAULT_OPTIONS);

    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.changedPage).toBe(original.changedPage);
  });

  it('should replace Lodash with webpack', async () => {
    await using originalFixture = await createFixture('next');
    await using replacedFixture = await createFixture('next');

    const original = await serveNext(originalFixture.root, ['--webpack']);
    const replaced = await serveNext(replacedFixture.root, ['--webpack'], DEFAULT_OPTIONS);

    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.changedPage).toBe(original.changedPage);
  });
});
