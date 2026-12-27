import type { Manifest } from '../types/Manifest.ts';

/**
 * Converts a manifest to the JSON that `readPrebuiltManifest` reads. The build of es-toolkit writes it to its package.
 *
 * @param {Manifest} manifest - The manifest to convert.
 * @returns {string} The manifest in JSON, with each `Map` as an object.
 *
 * @example
 * serializeManifest(
 *   new Map([['es-toolkit', new Map([['chunk', { path: 'es-toolkit/array/chunk', imported: 'chunk' }]])]])
 * );
 * // Returns: '{"es-toolkit":{"chunk":{"path":"es-toolkit/array/chunk","imported":"chunk"}}}'
 */
export function serializeManifest(manifest: Manifest): string {
  return JSON.stringify(
    Object.fromEntries([...manifest].map(([entry, subpaths]) => [entry, Object.fromEntries(subpaths)]))
  );
}
