import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Fixture } from '@fixture-kit/core';

const PACKAGE_DIR = path.resolve(import.meta.dirname, '../..');

async function run() {
  await using workspace = await Fixture.fromDirectory(path.join(PACKAGE_DIR, 'fixtures/workspace'));
  const { root } = workspace;
  const shell = process.platform === 'win32';

  console.log(`Installing in ${root}`);

  execFileSync('yarn', ['pack', '--out', path.join(root, 'es-toolkit.tgz')], {
    cwd: path.resolve(PACKAGE_DIR, '../es-toolkit'),
    stdio: 'inherit',
    shell,
  });
  execFileSync('yarn', ['pack', '--out', path.join(root, 'unplugin.tgz')], {
    cwd: PACKAGE_DIR,
    stdio: 'inherit',
    shell,
  });

  for (const name of ['src', 'fixtures', 'vitest.integration.config.mts']) {
    fs.cpSync(path.join(PACKAGE_DIR, name), path.join(root, name), { recursive: true });
  }

  // Yarn passes the Plug'n'Play loader here, and it breaks Node.js in the temporary directory.
  const { NODE_OPTIONS: _, ...env } = process.env;

  execFileSync('npm', ['install', '--no-audit', '--no-fund', '--no-package-lock'], {
    cwd: root,
    env,
    stdio: 'inherit',
    shell,
  });
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc'], { cwd: root, env, stdio: 'inherit' });

  // The tests create their fixtures here, so that the fixtures find the packages in `node_modules`.
  const temporaryDirectory = path.join(root, 'tmp');

  fs.mkdirSync(temporaryDirectory);
  execFileSync(
    process.execPath,
    ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.integration.config.mts', ...process.argv.slice(2)],
    { cwd: root, env: { ...env, TMPDIR: temporaryDirectory, TEMP: temporaryDirectory }, stdio: 'inherit' }
  );
}

await run();
