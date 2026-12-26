import { describe, expect, it } from 'vitest';
import { type ChildProcess, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createFixture, LODASH_MARK, readScripts } from '../helpers/fixture.ts';

const NEXT = path.resolve(import.meta.dirname, '../node_modules/next/dist/bin/next');

function startNext(
  root: string,
  args: string[],
  env: Record<string, string>
): { process: ChildProcess; output(): string } {
  const child = spawn(process.execPath, [NEXT, ...args], {
    cwd: root,
    // Vitest sets `NODE_ENV` to `test`, which Next.js does not expect.
    env: {
      ...process.env,
      NODE_ENV: args[0] === 'dev' ? 'development' : 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      ...env,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';

  child.stdout.on('data', chunk => (output += chunk));
  child.stderr.on('data', chunk => (output += chunk));

  return { process: child, output: () => output };
}

/** Builds the fixture, and returns the prerendered page and the code of the build. */
async function build(root: string, distDir: string, args: string[], env: Record<string, string> = {}) {
  const next = startNext(root, ['build', ...args], { FIXTURE_DIST_DIR: distDir, ...env });
  const exitCode = await new Promise(resolve => next.process.on('close', resolve));
  const page = path.join(root, distDir, 'server/app/index.html');

  return {
    exitCode,
    output: next.output(),
    page: exitCode === 0 ? readMain(fs.readFileSync(page, 'utf8')) : null,
    code: exitCode === 0 ? readScripts(path.join(root, distDir)) : '',
  };
}

function readMain(html: string): string {
  return /<main.*<\/main>/s.exec(html)![0];
}

/** Requests the page from the dev server before and after a change, and returns both with the compiled code. */
async function serve(root: string, distDir: string, args: string[], env: Record<string, string> = {}) {
  const port = 20_000 + Math.floor(Math.random() * 20_000);
  const next = startNext(root, ['dev', '--port', String(port), ...args], { FIXTURE_DIST_DIR: distDir, ...env });

  async function request(isReady: (page: string) => boolean): Promise<string> {
    for (let i = 0; i < 200; i++) {
      try {
        const page = readMain(await (await fetch(`http://localhost:${port}/`)).text());

        if (isReady(page)) {
          return page;
        }
      } catch {
        // The server is not ready yet.
      }
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    throw new Error(`The dev server did not return the page:\n${next.output()}`);
  }

  try {
    const page = await request(() => true);
    const code = readScripts(path.join(root, distDir));
    const file = path.join(root, 'src/result.ts');

    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(`'a.b'),`, `'a.b') + _.size([1, 2, 3]),`));

    return { page, code, changedPage: await request(page => page.includes('&quot;get&quot;:5')) };
  } finally {
    const closed = new Promise(resolve => next.process.on('close', resolve));
    next.process.kill();
    await closed;
  }
}

const ON = { FIXTURE_OPTIONS: '{}' };

describe('next build', () => {
  it('replaces Lodash with Turbopack', async () => {
    const root = createFixture('next', 'next-turbopack');
    const original = await build(root, '.next-original', []);
    const replaced = await build(root, '.next', [], { FIXTURE_OPTIONS: '{"onUnsupported":"error"}' });

    expect(original.exitCode, original.output).toBe(0);
    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.exitCode, replaced.output).toBe(0);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.output).not.toContain('@es-toolkit/unplugin');
  });

  it('replaces Lodash with webpack', async () => {
    const root = createFixture('next', 'next-webpack');
    const original = await build(root, '.next-original', ['--webpack']);
    const replaced = await build(root, '.next', ['--webpack'], { FIXTURE_OPTIONS: '{"onUnsupported":"error"}' });

    expect(original.exitCode, original.output).toBe(0);
    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.exitCode, replaced.output).toBe(0);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.output).not.toContain('@es-toolkit/unplugin');
  });

  it('passes a RegExp to the loader of Turbopack', async () => {
    const root = createFixture('next', 'next-turbopack-exclude');
    const { exitCode, code } = await build(root, '.next', [], { ...ON, FIXTURE_EXCLUDE: 'node_modules' });

    expect(exitCode).toBe(0);
    expect(code).toContain(LODASH_MARK);
  });

  it('runs next to a rule of the user for the same files', async () => {
    const root = createFixture('next', 'next-turbopack-rule');
    const { page, code } = await build(root, '.next', [], { ...ON, FIXTURE_USER_RULE: '1' });

    expect(page).toContain('data-user-loader');
    expect(code).not.toContain(LODASH_MARK);
  });

  it('reports code that needs Lodash', async () => {
    const root = createFixture('next', 'next-report');
    const file = path.join(root, 'app/page.js');

    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('_.isEqual([1], [1])', '_.chain([1]).value()'));

    const error = { FIXTURE_OPTIONS: '{"onUnsupported":"error"}' };
    const turbopack = await build(root, '.next', [], ON);
    const turbopackError = await build(root, '.next', [], error);
    const webpack = await build(root, '.next', ['--webpack'], ON);
    // This build reads the modules from the persistent cache of the previous one.
    const webpackError = await build(root, '.next', ['--webpack'], error);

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
  it('replaces Lodash with Turbopack', async () => {
    const original = await serve(createFixture('next', 'next-dev-original'), '.next', []);
    const replaced = await serve(createFixture('next', 'next-dev-turbopack'), '.next', [], ON);

    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.changedPage).toBe(original.changedPage);
  });

  it('replaces Lodash with webpack', async () => {
    const original = await serve(createFixture('next', 'next-dev-webpack-original'), '.next', ['--webpack']);
    const replaced = await serve(createFixture('next', 'next-dev-webpack'), '.next', ['--webpack'], ON);

    expect(original.code).toContain(LODASH_MARK);
    expect(replaced.code).not.toContain(LODASH_MARK);
    expect(replaced.page).toBe(original.page);
    expect(replaced.changedPage).toBe(original.changedPage);
  });
});
