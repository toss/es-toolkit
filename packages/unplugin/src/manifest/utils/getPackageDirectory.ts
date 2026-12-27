import { createRequire } from 'node:module';
import path from 'node:path';

export function getPackageDirectory() {
  for (const importer of [path.join(process.cwd(), 'noop.js'), import.meta.filename]) {
    try {
      return path.dirname(createRequire(importer).resolve('es-toolkit/package.json'));
    } catch {
      continue;
    }
  }

  throw new Error('[@es-toolkit/unplugin] es-toolkit is not installed. Install it with `npm install es-toolkit`.');
}
