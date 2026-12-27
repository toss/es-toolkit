import fs from 'node:fs';
import path from 'node:path';
import { Fixture } from '@fixture-kit/core';

export function createFixture(name: string) {
  return Fixture.fromDirectory(path.resolve(import.meta.dirname, '../../fixtures', name), {
    plugins: [
      {
        // Git ignores `node_modules`, so the fixtures keep their packages in `deps`.
        setup({ root }) {
          if (fs.existsSync(path.join(root, 'deps'))) {
            fs.renameSync(path.join(root, 'deps'), path.join(root, 'node_modules'));
          }
        },
      },
    ],
  });
}
