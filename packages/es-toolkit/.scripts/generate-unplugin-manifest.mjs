// Writes the subpath of every function to `dist`, so that `@es-toolkit/unplugin` does not have to parse the index files
// in every build. It runs the code of the plugin, which older versions of es-toolkit without this file still need.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { PREBUILT_MANIFEST_FILE } from '../../unplugin/src/manifest/constants/files.ts';
import { readManifest } from '../../unplugin/src/manifest/utils/readManifest.ts';
import { serializeManifest } from '../../unplugin/src/manifest/utils/serializeManifest.ts';

const rootDir = path.resolve(import.meta.dirname, '..');

writeFileSync(path.join(rootDir, PREBUILT_MANIFEST_FILE), serializeManifest(readManifest(rootDir)));
