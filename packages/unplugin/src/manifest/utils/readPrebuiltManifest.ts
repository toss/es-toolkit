import fs from 'node:fs';
import path from 'node:path';
import { PREBUILT_MANIFEST_FILE } from '../constants/files.ts';
import type { Manifest } from '../types/Manifest.ts';
import type { Subpath } from '../types/Subpath.ts';

export function readPrebuiltManifest(packageDirectory: string): Manifest | null {
  const file = path.join(packageDirectory, PREBUILT_MANIFEST_FILE);

  // es-toolkit 1.54.0 does not have the file.
  if (!fs.existsSync(file)) {
    return null;
  }

  const { entries, compatNameByLowerCase } = JSON.parse(fs.readFileSync(file, 'utf8'));

  return {
    entries: new Map(
      Object.entries<Record<string, Subpath>>(entries).map(([entry, subpaths]) => [
        entry,
        new Map(Object.entries(subpaths)),
      ])
    ),
    compatNameByLowerCase: new Map(Object.entries<string>(compatNameByLowerCase)),
  };
}
