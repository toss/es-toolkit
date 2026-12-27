import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PACKAGE_DIR = path.resolve(import.meta.dirname, '../..');

function run() {
  // Turbopack does not follow the symbolic link of the temporary directory on macOS.
  const directory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'es-toolkit-unplugin-')));
  const shell = process.platform === 'win32';

  console.log(`Installing in ${directory}`);

  execFileSync('yarn', ['pack', '--out', path.join(directory, 'es-toolkit.tgz')], {
    cwd: path.resolve(PACKAGE_DIR, '../es-toolkit'),
    stdio: 'inherit',
    shell,
  });
  execFileSync('yarn', ['pack', '--out', path.join(directory, 'unplugin.tgz')], {
    cwd: PACKAGE_DIR,
    stdio: 'inherit',
    shell,
  });

  fs.cpSync(path.join(PACKAGE_DIR, 'src'), path.join(directory, 'src'), { recursive: true });
  fs.cpSync(path.join(PACKAGE_DIR, 'fixtures'), path.join(directory, 'fixtures'), { recursive: true });
  fs.cpSync(path.join(import.meta.dirname, 'tsconfig.json'), path.join(directory, 'tsconfig.json'));
  fs.cpSync(
    path.join(PACKAGE_DIR, 'vitest.integration.config.mts'),
    path.join(directory, 'vitest.integration.config.mts')
  );

  const packageJson = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'package.json'), 'utf8'));

  packageJson.dependencies['es-toolkit'] = 'file:es-toolkit.tgz';
  packageJson.dependencies['@es-toolkit/unplugin'] = 'file:unplugin.tgz';

  fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify(packageJson, null, 2));

  // Yarn passes the Plug'n'Play loader here, and it breaks Node.js in the temporary directory.
  const { NODE_OPTIONS: _, ...env } = process.env;

  execFileSync('npm', ['install', '--no-audit', '--no-fund', '--no-package-lock'], {
    cwd: directory,
    env,
    stdio: 'inherit',
    shell,
  });
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc'], {
    cwd: directory,
    env,
    stdio: 'inherit',
  });
  execFileSync(
    process.execPath,
    ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.integration.config.mts', ...process.argv.slice(2)],
    { cwd: directory, env, stdio: 'inherit' }
  );

  fs.rmSync(directory, { recursive: true, force: true });
}

run();
