import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildNext } from './utils/buildNext.ts';
import { serveNext } from './utils/serveNext.ts';
import { LODASH_MARK } from '../constants/marks.ts';
import { createFixture } from '../utils/createFixture.ts';

const DEFAULT_OPTIONS = { FIXTURE_OPTIONS: '{}' };

describe('next build', () => {
  it('should replace Lodash with Turbopack', async () => {
    const root = createFixture('next', 'next-turbopack');
    const original = await buildNext(root, '.next-original', []);
    const replaced = await buildNext(root, '.next', [], { FIXTURE_OPTIONS: '{"onUnsupported":"error"}' });

    expect(original.exitCode, original.output).toBe(0);
    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.exitCode, replaced.output).toBe(0);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.output).not.toContain('@es-toolkit/unplugin');
  });

  it('should replace Lodash with webpack', async () => {
    const root = createFixture('next', 'next-webpack');
    const original = await buildNext(root, '.next-original', ['--webpack']);
    const replaced = await buildNext(root, '.next', ['--webpack'], { FIXTURE_OPTIONS: '{"onUnsupported":"error"}' });

    expect(original.exitCode, original.output).toBe(0);
    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.exitCode, replaced.output).toBe(0);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.output).not.toContain('@es-toolkit/unplugin');
  });

  it('should pass a RegExp to the loader of Turbopack', async () => {
    const root = createFixture('next', 'next-turbopack-exclude');
    const { exitCode, code } = await buildNext(root, '.next', [], {
      ...DEFAULT_OPTIONS,
      FIXTURE_EXCLUDE: 'node_modules',
    });

    expect(exitCode).toBe(0);
    expect(code).toContain(LODASH_MARK);
  });

  it('should run next to a rule of the user for the same files', async () => {
    const root = createFixture('next', 'next-turbopack-rule');
    const { page, code } = await buildNext(root, '.next', [], { ...DEFAULT_OPTIONS, FIXTURE_USER_RULE: '1' });

    expect(page).toContain('data-user-loader');
    expect(code).not.toContain(LODASH_MARK);
  });

  it('should report code that needs Lodash', async () => {
    const root = createFixture('next', 'next-report');
    const file = path.join(root, 'app/page.js');

    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('_.isEqual([1], [1])', '_.chain([1]).value()'));

    const error = { FIXTURE_OPTIONS: '{"onUnsupported":"error"}' };
    const turbopack = await buildNext(root, '.next', [], DEFAULT_OPTIONS);
    const turbopackError = await buildNext(root, '.next', [], error);
    const webpack = await buildNext(root, '.next', ['--webpack'], DEFAULT_OPTIONS);
    // This build reads the modules from the persistent cache of the previous one.
    const webpackError = await buildNext(root, '.next', ['--webpack'], error);

    expect(turbopack.exitCode).toBe(0);
    expect(turbopack.output).toContain('app/page.js: _.chain');
    expect(turbopackError.exitCode).not.toBe(0);
    expect(turbopackError.output).toContain('app/page.js: _.chain');
    expect(webpack.exitCode).toBe(0);
    expect(webpack.output).toContain('app/page.js: _.chain');
    expect(webpackError.exitCode).not.toBe(0);
    expect(webpackError.output).toContain('app/page.js: _.chain');
  });
});

describe('next dev', () => {
  it('should replace Lodash with Turbopack', async () => {
    const original = await serveNext(createFixture('next', 'next-dev-original'), []);
    const replaced = await serveNext(createFixture('next', 'next-dev-turbopack'), [], DEFAULT_OPTIONS);

    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.changedPage).toBe(original.changedPage);
  });

  it('should replace Lodash with webpack', async () => {
    const original = await serveNext(createFixture('next', 'next-dev-webpack-original'), ['--webpack']);
    const replaced = await serveNext(createFixture('next', 'next-dev-webpack'), ['--webpack'], DEFAULT_OPTIONS);

    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.changedPage).toBe(original.changedPage);
  });
});
