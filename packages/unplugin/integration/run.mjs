// Runs the integration tests against the packages that users install.
//
// The repository uses Yarn Plug'n'Play, which Turbopack does not support. So this packs es-toolkit and the plugin,
// copies this directory to a temporary one, and installs everything there with npm.
//
//   node integration/run.mjs [arguments of Vitest]
//   node integration/run.mjs --latest    Uses the latest version of each bundler instead of the ones in package.json.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BUNDLERS = [
  '@farmfe/core',
  '@rsbuild/core',
  '@rspack/core',
  'bun',
  'esbuild',
  'next',
  'rolldown',
  'rollup',
  'vite',
  'webpack',
];

const source = import.meta.dirname;
const packages = path.resolve(source, '../..');
const isLatest = process.argv.includes('--latest');
const vitestArguments = process.argv.slice(2).filter(argument => argument !== '--latest');

// The path is resolved, because the temporary directory is a symbolic link on macOS.
const directory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'es-toolkit-unplugin-')));

// Yarn passes the Plug'n'Play loader to child processes here. It must not be used in the temporary directory.
const { NODE_OPTIONS: _, ...env } = process.env;

function run(command, args, options) {
  // Yarn and npm are `.cmd` files on Windows, which only run in a shell.
  execFileSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32', ...options });
}

console.log(`Installing in ${directory}`);
run('yarn', ['pack', '--out', path.join(directory, 'es-toolkit.tgz')], { cwd: path.join(packages, 'es-toolkit') });
run('yarn', ['pack', '--out', path.join(directory, 'unplugin.tgz')], { cwd: path.join(packages, 'unplugin') });

fs.cpSync(source, directory, { recursive: true });
// The manifest is not exported, so its test reads the source.
fs.cpSync(path.join(packages, 'unplugin/src'), path.join(directory, 'src'), { recursive: true });

const file = path.join(directory, 'package.json');
const packageJson = JSON.parse(fs.readFileSync(file, 'utf8'));

packageJson.dependencies['es-toolkit'] = 'file:es-toolkit.tgz';
packageJson.dependencies['@es-toolkit/unplugin'] = 'file:unplugin.tgz';
if (isLatest) {
  for (const name of BUNDLERS) {
    packageJson.dependencies[name] = 'latest';
  }
}
fs.writeFileSync(file, JSON.stringify(packageJson, null, 2));

run('npm', ['install', '--no-audit', '--no-fund', '--no-package-lock'], { cwd: directory, env });
run(process.execPath, ['node_modules/typescript/bin/tsc', '--noEmit'], { cwd: directory, env, shell: false });
run(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...vitestArguments], {
  cwd: directory,
  env,
  shell: false,
});

// The directory stays when a test fails, so that the bundles can be read.
fs.rmSync(directory, { recursive: true, force: true });
