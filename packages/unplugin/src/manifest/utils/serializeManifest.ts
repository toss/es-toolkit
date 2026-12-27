import type { Manifest } from '../types/Manifest.ts';

/**
 * Converts a manifest to the JSON that `readPrebuiltManifest` reads. The build of es-toolkit writes it to its package.
 *
 * @param {Manifest} manifest - The manifest to convert.
 * @returns {string} The manifest in JSON, with each `Map` as an object.
 *
 * @example
 * serializeManifest({
 *   entries: new Map([['es-toolkit', new Map([['chunk', { path: 'es-toolkit/array/chunk', imported: 'chunk' }]])]]),
 *   compatNameByLowerCase: new Map([['isequal', 'isEqual']]),
 * });
 * // Returns: '{"entries":{"es-toolkit":{"chunk":{"path":"es-toolkit/array/chunk","imported":"chunk"}}},
 * //            "compatNameByLowerCase":{"isequal":"isEqual"}}'
 */
export function serializeManifest({ entries, compatNameByLowerCase }: Manifest): string {
  return JSON.stringify({
    entries: Object.fromEntries([...entries].map(([entry, subpaths]) => [entry, Object.fromEntries(subpaths)])),
    compatNameByLowerCase: Object.fromEntries(compatNameByLowerCase),
  });
}
