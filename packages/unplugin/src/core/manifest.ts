import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { nameOf, parseModule } from './ast.ts';

/**
 * The module that a function can be imported from on its own.
 */
export interface Subpath {
  /** The module specifier, such as `es-toolkit/array/chunk`. */
  path: string;
  /** The name to import from the module. Subpaths of `es-toolkit/compat` export the function as `default`. */
  imported: string;
}

/**
 * Where each function of the installed es-toolkit lives.
 */
export interface Manifest {
  /** Function name to subpath, for each entry point: `es-toolkit`, `es-toolkit/array`, `es-toolkit/compat`, and so on. */
  entries: Map<string, Map<string, Subpath>>;
  /** Lowercase function name to function name, to read packages such as `lodash.isequal`. */
  compatNamesByLowerCase: Map<string, string>;
}

const COMPAT = 'es-toolkit/compat';
/** Categories that have subpaths but only export types. */
const TYPE_ONLY_CATEGORIES = new Set(['types']);

const manifestCache = new Map<string, Manifest>();

/**
 * Reads the manifest of the es-toolkit that is installed for the project.
 *
 * It looks from the current directory first, and then from this package, whose peer dependency is es-toolkit.
 *
 * @returns The manifest.
 * @throws {Error} If es-toolkit is not installed, or its files are not laid out as expected.
 */
export function loadManifest(): Manifest {
  const packageDirectory = findPackageDirectory([path.join(process.cwd(), 'noop.js'), import.meta.filename]);
  let manifest = manifestCache.get(packageDirectory);

  if (manifest == null) {
    manifest = readManifest(packageDirectory);
    manifestCache.set(packageDirectory, manifest);
  }

  return manifest;
}

function findPackageDirectory(importers: string[]): string {
  for (const importer of importers) {
    try {
      return path.dirname(createRequire(importer).resolve('es-toolkit/package.json'));
    } catch {
      // Not installed for this importer. Try the next one.
    }
  }

  throw new Error('[@es-toolkit/unplugin] es-toolkit is not installed. Install it with `npm install es-toolkit`.');
}

/**
 * Builds a manifest from the files of an es-toolkit package.
 *
 * It reads the barrel files without running them. Each of them imports one module per line and exports the names:
 *
 * ```js
 * import { chunk } from './array/chunk.mjs';
 * export { chunk };
 * ```
 *
 * @param packageDirectory - The directory of the es-toolkit package.
 * @returns The manifest.
 * @throws {Error} If the barrel files are not laid out as expected.
 */
export function readManifest(packageDirectory: string): Manifest {
  const { exports } = JSON.parse(fs.readFileSync(path.join(packageDirectory, 'package.json'), 'utf8')) as {
    exports: Record<string, unknown>;
  };
  const categories = Object.keys(exports)
    .map(key => /^\.\/(\w+)\/\*$/.exec(key)?.[1])
    .filter(category => category != null && category !== 'compat' && !TYPE_ONLY_CATEGORIES.has(category)) as string[];

  const entries: Manifest['entries'] = new Map();

  entries.set('es-toolkit', readBarrel(packageDirectory, '', categories));
  for (const category of categories) {
    entries.set(`es-toolkit/${category}`, readBarrel(packageDirectory, category, categories));
  }

  const compat = readCompat(packageDirectory);
  entries.set(COMPAT, compat);

  for (const [entry, subpaths] of entries) {
    if (subpaths.size === 0) {
      throw new Error(
        `[@es-toolkit/unplugin] Could not find the functions of ${entry} in ${packageDirectory}. ` +
          'This version of es-toolkit may not be supported. Update @es-toolkit/unplugin and es-toolkit.'
      );
    }
  }

  const compatNamesByLowerCase = new Map<string, string>();

  for (const name of compat.keys()) {
    compatNamesByLowerCase.set(name.toLowerCase(), name);
  }

  return { entries, compatNamesByLowerCase };
}

function readBarrel(packageDirectory: string, category: string, categories: string[]): Map<string, Subpath> {
  const subpaths = new Map<string, Subpath>();

  for (const { exported, imported, source } of readReexports(path.join(packageDirectory, 'dist', category))) {
    const file = path.posix.join(category, source).replace(/\.mjs$/, '');
    const [fileCategory, ...rest] = file.split('/');

    // Only files directly inside a category can be imported as `es-toolkit/{category}/{file}`.
    if (categories.includes(fileCategory) && rest.length === 1) {
      subpaths.set(exported, { path: `es-toolkit/${file}`, imported });
    }
  }

  return subpaths;
}

function readCompat(packageDirectory: string): Map<string, Subpath> {
  const subpaths = new Map<string, Subpath>();
  const aliases = new Map<string, string>();

  for (const { exported, imported } of readReexports(path.join(packageDirectory, 'dist', 'compat'))) {
    if (exported === 'default') {
      continue;
    }

    if (fs.existsSync(path.join(packageDirectory, 'compat', `${exported}.js`))) {
      subpaths.set(exported, { path: `${COMPAT}/${exported}`, imported: 'default' });
    } else {
      aliases.set(exported, imported);
    }
  }

  // `entries` and `entriesIn` have no subpath of their own. They are the same functions as `toPairs` and `toPairsIn`.
  for (const [alias, name] of aliases) {
    const subpath = subpaths.get(name);

    if (subpath != null) {
      subpaths.set(alias, subpath);
    }
  }

  return subpaths;
}

function readReexports(directory: string): Array<{ exported: string; imported: string; source: string }> {
  const file = path.join(directory, 'index.mjs');
  const module = parseModule(fs.readFileSync(file, 'utf8'), file);
  const imports = new Map<string, { imported: string; source: string }>();
  const reexports: Array<{ exported: string; imported: string; source: string }> = [];

  for (const statement of module?.program.body ?? []) {
    if (statement.type === 'ImportDeclaration') {
      for (const specifier of statement.specifiers) {
        if (specifier.type === 'ImportSpecifier') {
          imports.set(specifier.local.name, { imported: nameOf(specifier.imported), source: statement.source.value });
        }
      }
    }

    if (statement.type === 'ExportNamedDeclaration') {
      for (const specifier of statement.specifiers) {
        const origin =
          statement.source != null
            ? { imported: nameOf(specifier.local), source: statement.source.value }
            : imports.get(nameOf(specifier.local));

        if (origin != null) {
          reexports.push({ exported: nameOf(specifier.exported), ...origin });
        }
      }
    }
  }

  return reexports;
}
