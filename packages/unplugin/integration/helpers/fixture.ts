import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

/**
 * Copies a fixture to a new directory, and installs the packages in its `deps` directory to `node_modules`.
 *
 * The copy is next to `node_modules`, so that it finds es-toolkit, Lodash, and the bundlers.
 *
 * @param fixture - The name of a directory in `fixtures`.
 * @param name - The name of the copy. It must be different for each test.
 * @returns The path of the copy.
 */
export function createFixture(fixture: string, name: string): string {
  const root = path.join(ROOT, '.tmp', name);

  fs.rmSync(root, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'fixtures', fixture), root, { recursive: true });

  if (fs.existsSync(path.join(root, 'deps'))) {
    fs.renameSync(path.join(root, 'deps'), path.join(root, 'node_modules'));
  }

  return root;
}

/**
 * Runs a bundle with Node.js and returns the JSON that the fixture prints.
 *
 * It is always the last line. The runtime of Farm may print notices before it.
 */
export function run(file: string): unknown {
  return JSON.parse(execFileSync(process.execPath, [file], { encoding: 'utf8' }).trim().split('\n').at(-1)!);
}

/**
 * Reads every JavaScript file in a directory as one string.
 */
export function readScripts(directory: string): string {
  return fs
    .readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .filter(file => /\.[cm]?js$/.test(file))
    .map(file => fs.readFileSync(path.join(directory, file), 'utf8'))
    .join('\n');
}

/** Text that only the source of Lodash has. */
export const LODASH_MARK = '__lodash_hash_undefined__';
/** Text that only the default object of `es-toolkit/compat` has. */
export const COMPAT_OBJECT_MARK = '.partialRight.placeholder = toolkit';
