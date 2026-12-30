import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Fixture } from '@fixture-kit/core';

const PACKAGE_DIR = path.resolve(import.meta.dirname, '..');

async function run() {
  await using workspace = await Fixture.fromDirectory(path.join(PACKAGE_DIR, 'tests/typescript-versions'));
  const { root } = workspace;

  execFileSync('yarn', ['pack', '--out', path.join(root, 'es-toolkit.tgz')], { cwd: PACKAGE_DIR, stdio: 'inherit' });
  fs.cpSync(path.join(PACKAGE_DIR, 'tests/types'), path.join(root, 'types'), { recursive: true });

  // Yarn passes the Plug'n'Play loader here, and it breaks Node.js in the temporary directory.
  const { NODE_OPTIONS: _, ...env } = process.env;

  execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock'], {
    cwd: root,
    env,
    stdio: 'inherit',
  });

  const { exports } = readJson(path.join(root, 'node_modules/es-toolkit/package.json'));
  const entrypoints = Object.keys(exports).filter(entry => !entry.includes('*') && entry !== './package.json');
  const source = entrypoints
    .map((entry, index) => `export * as entry${index} from '${path.posix.join('es-toolkit', entry)}';\n`)
    .join('');

  fs.writeFileSync(path.join(root, 'entrypoints.mts'), source);
  fs.writeFileSync(path.join(root, 'entrypoints.cts'), source);

  const { dependencies } = readJson(path.join(root, 'package.json'));

  for (const name of Object.keys(dependencies).filter(name => name.startsWith('typescript-'))) {
    const directory = path.join(root, 'node_modules', name);
    const tsc = path.join(directory, readJson(path.join(directory, 'package.json')).bin.tsc);

    for (const project of ['tsconfig.json', 'types/tsconfig.json']) {
      const startedAt = Date.now();
      const { status } = spawnSync(process.execPath, [tsc, '-p', project], { cwd: root, env, stdio: 'inherit' });

      console.log(`${status === 0 ? 'pass' : 'FAIL'} ${name} ${project} (${Date.now() - startedAt}ms)`);

      if (status !== 0) {
        process.exitCode = 1;
      }
    }
  }
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

await run();
