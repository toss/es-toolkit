import type { Manifest } from './types/Manifest.ts';
import { getPackageDirectory } from './utils/getPackageDirectory.ts';
import { readManifest } from './utils/readManifest.ts';

const manifestByDirectory = new Map<string, Manifest>();

export function loadManifest() {
  const packageDirectory = getPackageDirectory();
  const manifest = manifestByDirectory.get(packageDirectory) ?? readManifest(packageDirectory);

  manifestByDirectory.set(packageDirectory, manifest);

  return manifest;
}
