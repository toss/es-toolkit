import type { Library } from '../../types/Library.ts';
import type { TransformOptions } from '../../types/TransformOptions.ts';

type Replacement = { type: 'library'; library: Library } | { type: 'function'; path: string } | { type: 'unsupported' };

const LODASH_ROOT = /^lodash(?:-es)?$/;
const LODASH_MODULE = /^lodash(?:-es)?[./]/;
const LODASH_SUBPATH = /^lodash(?:-es)?\/(\w+)(?:\.js)?$/;
const LODASH_PACKAGE = /^lodash\.(\w+)$/;

export function getReplacement(source: string, options: TransformOptions): Replacement | null {
  const { manifest, lodash, subpathImports, excludeFunctions } = options;
  const compatSubpaths = manifest.entries.get('es-toolkit/compat')!;

  if (lodash && LODASH_ROOT.test(source)) {
    const subpathByName = new Map(compatSubpaths);

    for (const name of excludeFunctions) {
      subpathByName.delete(name);
    }

    return { type: 'library', library: { source, isLodash: true, subpathByName } };
  }

  if (subpathImports && manifest.entries.has(source)) {
    return { type: 'library', library: { source, isLodash: false, subpathByName: manifest.entries.get(source)! } };
  }

  if (!lodash || !LODASH_MODULE.test(source)) {
    return null;
  }

  const packageName = LODASH_PACKAGE.exec(source)?.[1] ?? '';
  const name = LODASH_SUBPATH.exec(source)?.[1] ?? manifest.compatNameByLowerCase.get(packageName) ?? '';

  if (excludeFunctions.has(name)) {
    return null;
  }

  const subpath = compatSubpaths.get(name);

  if (subpath == null) {
    return { type: 'unsupported' };
  }

  return { type: 'function', path: subpath.path };
}
