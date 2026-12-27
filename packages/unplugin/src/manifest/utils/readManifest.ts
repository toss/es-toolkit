import fs from 'node:fs';
import path from 'node:path';
import { getReexports } from './getReexports.ts';
import { ESToolkitUnpluginError } from '../../errors/ESToolkitUnpluginError.ts';
import type { Manifest } from '../types/Manifest.ts';
import type { Subpath } from '../types/Subpath.ts';

export function readManifest(packageDirectory: string): Manifest {
  const { exports } = JSON.parse(fs.readFileSync(path.join(packageDirectory, 'package.json'), 'utf8'));
  const categories: string[] = [];

  for (const key of Object.keys(exports)) {
    const category = /^\.\/(\w+)\/\*$/.exec(key)?.[1];

    if (category != null && category !== 'compat' && category !== 'types') {
      categories.push(category);
    }
  }

  const compatSubpaths = getCompatSubpaths(packageDirectory);
  const entries = new Map([
    ['es-toolkit', getSubpaths(packageDirectory, '', categories)],
    ['es-toolkit/compat', compatSubpaths],
  ]);

  for (const category of categories) {
    entries.set(`es-toolkit/${category}`, getSubpaths(packageDirectory, category, categories));
  }

  for (const [entry, subpaths] of entries) {
    if (subpaths.size === 0) {
      throw new ESToolkitUnpluginError(
        `[@es-toolkit/unplugin] Could not find the functions of ${entry} in ${packageDirectory}. ` +
          'This version of es-toolkit may not be supported. Update @es-toolkit/unplugin and es-toolkit.'
      );
    }
  }

  return {
    entries,
    compatNameByLowerCase: new Map([...compatSubpaths.keys()].map(x => [x.toLowerCase(), x])),
  };
}

function getCompatSubpaths(packageDirectory: string) {
  const subpathByName = new Map<string, Subpath>();
  const reexports = getReexports(path.join(packageDirectory, 'dist/compat/index.mjs'));

  for (const { exported } of reexports) {
    if (fs.existsSync(path.join(packageDirectory, 'compat', `${exported}.js`))) {
      subpathByName.set(exported, { path: `es-toolkit/compat/${exported}`, imported: 'default' });
    }
  }

  // `entries` and `entriesIn` have no subpath, but they are the same functions as `toPairs` and `toPairsIn`.
  for (const { exported, imported } of reexports) {
    const subpath = subpathByName.get(imported);

    if (exported !== 'default' && !subpathByName.has(exported) && subpath != null) {
      subpathByName.set(exported, subpath);
    }
  }

  return subpathByName;
}

function getSubpaths(packageDirectory: string, entryCategory: string, categories: string[]) {
  const subpathByName = new Map<string, Subpath>();

  for (const { exported, imported, source } of getReexports(
    path.join(packageDirectory, 'dist', entryCategory, 'index.mjs')
  )) {
    const file = path.posix.join(entryCategory, source).replace(/\.mjs$/, '');
    const [category, ...rest] = file.split('/');

    if (categories.includes(category) && rest.length === 1) {
      subpathByName.set(exported, { path: `es-toolkit/${file}`, imported });
    }
  }

  return subpathByName;
}
