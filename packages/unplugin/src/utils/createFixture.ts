import fs from 'node:fs';
import path from 'node:path';

export function createFixture(fixture: string, name: string) {
  // The copy is next to `node_modules`, so that it finds es-toolkit, Lodash, and the bundlers.
  const root = path.resolve(import.meta.dirname, '../../.tmp', name);

  fs.rmSync(root, { recursive: true, force: true });
  fs.cpSync(path.resolve(import.meta.dirname, '../../fixtures', fixture), root, { recursive: true });

  if (fs.existsSync(path.join(root, 'deps'))) {
    fs.renameSync(path.join(root, 'deps'), path.join(root, 'node_modules'));
  }

  return root;
}
