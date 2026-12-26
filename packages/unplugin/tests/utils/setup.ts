import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

/**
 * Checks that es-toolkit is built, because the plugin reads the functions of es-toolkit from its built files.
 */
export function setup(): void {
  const directory = path.dirname(createRequire(import.meta.url).resolve('es-toolkit/package.json'));

  if (!fs.existsSync(path.join(directory, 'dist/index.mjs')) || !fs.existsSync(path.join(directory, 'compat'))) {
    throw new Error('es-toolkit is not built. Run `yarn workspace es-toolkit build` first.');
  }
}
